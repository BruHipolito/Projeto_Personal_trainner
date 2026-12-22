import { LIMITE_REENVIOS_POR_HORA, MINUTOS_RECUPERACAO_SENHA } from "../../../../configuracao/constantes.js";
import { Email } from "../../dominio/Email.js";
import { SenhaPlana } from "../../dominio/SenhaPlana.js";
import { TokenAcao } from "../../dominio/TokenAcao.js";
import { CredenciaisInvalidas, ContaBloqueada, SenhaAtualIncorreta, SenhaIgualAnterior, TokenInvalido } from "../../dominio/erros.js";
import type { DependenciasIdentidade } from "../portas/servicos.js";

const MS_POR_MINUTO = 60_000;
const MS_POR_HORA = 3_600_000;

/**
 * UC-17 (trocar senha). Exige a senha atual; falhas contam para o bloqueio (E-17.1).
 * Troca encerra todas as sessões, inclusive a atual (RN-14.4, RN-17.2).
 * Conta só Google ainda não tem senha atual: o fluxo dela entra com o login Google.
 */
export async function trocarSenha(
  d: DependenciasIdentidade,
  entrada: { usuarioUuid: string; senhaAtual: string; novaSenha: string },
): Promise<void> {
  const agora = d.relogio.agora();
  const usuario = await d.usuarios.buscarPorUuid(entrada.usuarioUuid);
  if (!usuario) throw new CredenciaisInvalidas();
  if (usuario.bloqueadoEm(agora)) throw new ContaBloqueada(usuario.minutosDeBloqueioRestantes(agora));

  const nova = SenhaPlana.criar(entrada.novaSenha);
  if (usuario.senhaHash) {
    if (!(await d.hasher.comparar(entrada.senhaAtual, usuario.senhaHash))) {
      usuario.registrarFalhaLogin(agora);
      await d.usuarios.salvar(usuario);
      throw new SenhaAtualIncorreta();
    }
    if (await d.hasher.comparar(nova.valor, usuario.senhaHash)) throw new SenhaIgualAnterior();
  }
  // Conta só Google não tem senha atual: define a senha sem pedi-la (RN-17.1).

  usuario.definirSenha(await d.hasher.gerar(nova.valor), agora);
  await d.usuarios.salvar(usuario);
  await d.sessoes.revogarTodasDoUsuario(usuario.uuid, "TROCA_SENHA", agora);
}

/**
 * UC-14: pedido de redefinição. Resposta sempre igual (RN-14.2). Além do limite, envio silencioso.
 */
export async function solicitarRedefinicaoSenha(d: DependenciasIdentidade, emailBruto: string): Promise<void> {
  const email = Email.criar(emailBruto);
  const usuario = await d.usuarios.buscarPorEmail(email.valor);
  if (!usuario) return;

  const agora = d.relogio.agora();
  const recentes = await d.tokens.contarCriadosDesde(usuario.uuid, "REDEFINIR_SENHA", new Date(agora.getTime() - MS_POR_HORA));
  if (recentes >= LIMITE_REENVIOS_POR_HORA) return;

  const { valor, hash } = d.ids.tokenOpaco();
  await d.tokens.salvar(
    TokenAcao.novo({ usuarioUuid: usuario.uuid, tipo: "REDEFINIR_SENHA", tokenHash: hash, validadeMs: MINUTOS_RECUPERACAO_SENHA * MS_POR_MINUTO, agora }),
  );
  await d.email.enviar({
    para: usuario.email,
    assunto: "Redefina sua senha na EloFit",
    texto: `Para criar uma nova senha, acesse: ${d.origemFront}/redefinir-senha?token=${valor}\nO link vale por ${MINUTOS_RECUPERACAO_SENHA} minutos e funciona uma vez.`,
  });
}

/**
 * UC-14 passo 3: define a nova senha pelo link. Provar acesso ao e-mail também confirma o e-mail.
 */
export async function redefinirSenha(d: DependenciasIdentidade, entrada: { token: string; novaSenha: string }): Promise<void> {
  const agora = d.relogio.agora();
  const token = await d.tokens.buscarPorHash(d.ids.hashDe(entrada.token));
  if (!token || token.tipo !== "REDEFINIR_SENHA" || !token.valido(agora)) throw new TokenInvalido();

  const usuario = await d.usuarios.buscarPorUuid(token.usuarioUuid);
  if (!usuario) throw new TokenInvalido();

  const nova = SenhaPlana.criar(entrada.novaSenha);
  if (usuario.senhaHash && (await d.hasher.comparar(nova.valor, usuario.senhaHash))) throw new SenhaIgualAnterior();

  usuario.definirSenha(await d.hasher.gerar(nova.valor), agora);
  usuario.confirmarEmail(agora);
  token.marcarUsado(agora);
  await d.usuarios.salvar(usuario);
  await d.tokens.salvar(token);
  await d.sessoes.revogarTodasDoUsuario(usuario.uuid, "TROCA_SENHA", agora);
}

