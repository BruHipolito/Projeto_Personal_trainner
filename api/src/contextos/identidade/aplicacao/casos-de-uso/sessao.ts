import { Email } from "../../dominio/Email.js";
import type { Usuario } from "../../dominio/Usuario.js";
import { Sessao } from "../../dominio/Sessao.js";
import { CredenciaisInvalidas, ContaBloqueada, EmailNaoConfirmado, SessaoInvalida } from "../../dominio/erros.js";
import type { DependenciasIdentidade, ClaimsAcesso } from "../portas/servicos.js";

export type ResultadoSessao = {
  accessToken: string;
  accessExpiraEm: Date;
  refreshToken: string;
  sessaoUuid: string;
};

export type ContextoRequisicao = { userAgentResumo: string | null; ipHash: string | null };

/** Hash fictício para igualar o tempo de resposta quando a conta não existe (RN-03.3). */
let hashFicticio: Promise<string> | null = null;
function obterHashFicticio(d: DependenciasIdentidade): Promise<string> {
  hashFicticio ??= d.hasher.gerar(d.ids.tokenOpaco().valor);
  return hashFicticio;
}

/** Emite access token e um novo refresh token para a sessão. */
async function emitirPar(d: DependenciasIdentidade, sessao: Sessao, papel: "PERSONAL" | "ALUNO"): Promise<ResultadoSessao> {
  const agora = d.relogio.agora();
  const refresh = d.ids.tokenOpaco();
  await d.sessoes.criarRefresh(sessao.uuid, refresh.hash, agora);
  const claims: ClaimsAcesso = { usuarioUuid: sessao.usuarioUuid, sessaoUuid: sessao.uuid, papel };
  const access = await d.acesso.emitir(claims);
  return {
    accessToken: access.token,
    accessExpiraEm: access.expiraEm,
    refreshToken: refresh.valor,
    sessaoUuid: sessao.uuid,
  };
}

/**
 * UC-03: login por e-mail e senha. Mensagens iguais para conta inexistente e senha errada.
 * Conta bloqueada e e-mail não confirmado só são informados depois de a senha ser conferida.
 */
export async function entrar(
  d: DependenciasIdentidade,
  entrada: { email: string; senha: string } & ContextoRequisicao,
): Promise<ResultadoSessao & { papel: "PERSONAL" | "ALUNO" }> {
  const email = Email.criar(entrada.email);
  const agora = d.relogio.agora();
  const usuario = await d.usuarios.buscarPorEmail(email.valor);

  if (!usuario) {
    await d.hasher.comparar(entrada.senha, await obterHashFicticio(d));
    throw new CredenciaisInvalidas();
  }
  if (usuario.bloqueadoEm(agora)) throw new ContaBloqueada(usuario.minutosDeBloqueioRestantes(agora));

  // Conta só Google (sem senha) cai aqui como credencial inválida. O redirecionamento de E-03.4 entra com o login Google.
  if (!usuario.senhaHash) {
    await d.hasher.comparar(entrada.senha, await obterHashFicticio(d));
    throw new CredenciaisInvalidas();
  }

  const senhaOk = await d.hasher.comparar(entrada.senha, usuario.senhaHash);
  if (!senhaOk) {
    usuario.registrarFalhaLogin(agora);
    await d.usuarios.salvar(usuario);
    throw new CredenciaisInvalidas();
  }
  if (!usuario.emailConfirmado) throw new EmailNaoConfirmado();

  usuario.registrarSucessoLogin();
  await d.usuarios.salvar(usuario);
  return abrirSessao(d, usuario, entrada);
}

/** Abre uma sessão nova para o usuário já autenticado (senha ou Google). */
export async function abrirSessao(d: DependenciasIdentidade, usuario: Usuario, contexto: ContextoRequisicao): Promise<ResultadoSessao & { papel: "PERSONAL" | "ALUNO" }> {
  const sessao = Sessao.nova({
    uuid: d.ids.uuid(),
    usuarioUuid: usuario.uuid,
    userAgentResumo: contexto.userAgentResumo,
    ipHash: contexto.ipHash,
    agora: d.relogio.agora(),
  });
  await d.sessoes.salvar(sessao);
  return { ...(await emitirPar(d, sessao, usuario.papel)), papel: usuario.papel };
}

/**
 * Rotação de refresh token (architecture §5.3). Apresentar um refresh já usado
 * presume roubo: a sessão inteira é revogada.
 */
export async function renovarSessao(d: DependenciasIdentidade, refreshBruto: string): Promise<ResultadoSessao> {
  const agora = d.relogio.agora();
  const hash = d.ids.hashDe(refreshBruto);
  const info = await d.sessoes.buscarRefresh(hash);
  if (!info) throw new SessaoInvalida();

  const sessao = await d.sessoes.buscarPorUuid(info.sessaoUuid);
  if (!sessao) throw new SessaoInvalida();

  const revogarPorReuso = async (): Promise<never> => {
    sessao.revogar("REUSO_DETECTADO", agora);
    await d.sessoes.salvar(sessao);
    throw new SessaoInvalida();
  };

  if (info.usado) return revogarPorReuso();
  if (!sessao.estaAtivaEm(agora)) {
    sessao.revogar("EXPIRADA", agora);
    await d.sessoes.salvar(sessao);
    throw new SessaoInvalida();
  }

  // Marcação atômica: se duas requisições usarem o mesmo refresh ao mesmo tempo, só uma vence.
  const marcado = await d.sessoes.marcarRefreshUsado(hash, agora);
  if (!marcado) return revogarPorReuso();

  const usuario = await d.usuarios.buscarPorUuid(sessao.usuarioUuid);
  if (!usuario) throw new SessaoInvalida();

  sessao.registrarUso(agora);
  await d.sessoes.salvar(sessao);
  return emitirPar(d, sessao, usuario.papel);
}

/** UC-13: encerra a sessão atual. Idempotente. */
export async function sair(d: DependenciasIdentidade, sessaoUuid: string): Promise<void> {
  const sessao = await d.sessoes.buscarPorUuid(sessaoUuid);
  if (!sessao) return;
  sessao.revogar("LOGOUT", d.relogio.agora());
  await d.sessoes.salvar(sessao);
}

/** Valida o access token e confirma no banco que a sessão ainda está ativa (architecture §5.6). */
export async function autenticarAcesso(d: DependenciasIdentidade, token: string): Promise<ClaimsAcesso | null> {
  const claims = await d.acesso.verificar(token);
  if (!claims) return null;
  const sessao = await d.sessoes.buscarPorUuid(claims.sessaoUuid);
  if (!sessao || !sessao.estaAtivaEm(d.relogio.agora())) return null;
  if (sessao.usuarioUuid !== claims.usuarioUuid) return null;
  return claims;
}

/** UC-13 via cookie: encerra a sessão dona do refresh token, mesmo com o access token expirado. */
export async function encerrarPorRefresh(d: DependenciasIdentidade, refreshBruto: string): Promise<void> {
  const info = await d.sessoes.buscarRefresh(d.ids.hashDe(refreshBruto));
  if (info) await sair(d, info.sessaoUuid);
}

/** Dados da conta do próprio usuário autenticado (aba "Meu perfil", UC-17). */
export async function obterUsuario(d: DependenciasIdentidade, usuarioUuid: string) {
  const usuario = await d.usuarios.buscarPorUuid(usuarioUuid);
  if (!usuario) throw new SessaoInvalida();
  return {
    uuid: usuario.uuid,
    papel: usuario.papel,
    nome: usuario.nome,
    email: usuario.email,
    emailConfirmado: usuario.emailConfirmado,
    temSenha: usuario.senhaHash !== null,
    vinculadaAoGoogle: usuario.googleSub !== null,
  };
}
