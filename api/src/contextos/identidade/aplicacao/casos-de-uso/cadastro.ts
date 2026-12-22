import { HORAS_CONFIRMACAO_EMAIL, LIMITE_REENVIOS_POR_HORA, VERSAO_TERMOS } from "../../../../configuracao/constantes.js";
import { Email } from "../../dominio/Email.js";
import { Nome } from "../../dominio/Nome.js";
import { SenhaPlana } from "../../dominio/SenhaPlana.js";
import { TokenAcao } from "../../dominio/TokenAcao.js";
import { Usuario, type Papel } from "../../dominio/Usuario.js";
import { EmailIndisponivel, EmailJaCadastrado, TermosNaoAceitos, TokenInvalido } from "../../dominio/erros.js";
import type { DependenciasIdentidade } from "../portas/servicos.js";

const MS_POR_HORA = 3_600_000;

export type EntradaCadastro = {
  papel: Papel;
  nome: string;
  email: string;
  senha: string;
  aceitouTermos: boolean;
};

/** Gera token de confirmação, guarda o hash e envia o link (UC-02 passos 4 e 5). */
async function enviarConfirmacao(d: DependenciasIdentidade, usuarioUuid: string, email: string): Promise<void> {
  const agora = d.relogio.agora();
  const { valor, hash } = d.ids.tokenOpaco();
  await d.tokens.salvar(
    TokenAcao.novo({ usuarioUuid, tipo: "CONFIRMAR_EMAIL", tokenHash: hash, validadeMs: HORAS_CONFIRMACAO_EMAIL * MS_POR_HORA, agora }),
  );
  await d.email.enviar({
    para: email,
    assunto: "Confirme seu e-mail na EloFit",
    texto: `Para confirmar seu e-mail, acesse: ${d.origemFront}/confirmar-email?token=${valor}\nO link vale por ${HORAS_CONFIRMACAO_EMAIL} horas e funciona uma vez.`,
  });
}

/**
 * UC-02: cria a conta por e-mail e senha. Falha de envio não desfaz o cadastro (E-02.7):
 * a conta fica pendente e o usuário pode pedir reenvio.
 */
export async function cadastrar(d: DependenciasIdentidade, entrada: EntradaCadastro): Promise<{ uuid: string; emailEnviado: boolean }> {
  if (!entrada.aceitouTermos) throw new TermosNaoAceitos();

  const nome = Nome.criar(entrada.nome);
  const email = Email.criar(entrada.email);
  const senha = SenhaPlana.criar(entrada.senha);

  if (await d.usuarios.buscarPorEmail(email.valor)) throw new EmailJaCadastrado();

  const agora = d.relogio.agora();
  const usuario = Usuario.novo({
    uuid: d.ids.uuid(),
    papel: entrada.papel,
    nome,
    email,
    senhaHash: await d.hasher.gerar(senha.valor),
    criadoEm: agora,
  });

  await d.usuarios.salvar(usuario); // lança EmailJaCadastrado se houver corrida no índice único
  await d.usuarios.registrarTermos(usuario.uuid, [
    { tipo: "TERMOS_USO", versao: VERSAO_TERMOS, aceitoEm: agora },
    { tipo: "POLITICA_PRIVACIDADE", versao: VERSAO_TERMOS, aceitoEm: agora },
  ]);

  let emailEnviado = true;
  try {
    await enviarConfirmacao(d, usuario.uuid, usuario.email);
  } catch {
    emailEnviado = false;
  }
  return { uuid: usuario.uuid, emailEnviado };
}

/**
 * UC-02-A e UC-17 (troca de e-mail): confirma com token de uso único (RN-02A.2).
 * Na troca, o e-mail novo passa a valer e o anterior recebe um aviso (RN-17.5).
 */
export async function confirmarEmail(d: DependenciasIdentidade, tokenBruto: string): Promise<void> {
  const agora = d.relogio.agora();
  const token = await d.tokens.buscarPorHash(d.ids.hashDe(tokenBruto));
  const tipoValido = token?.tipo === "CONFIRMAR_EMAIL" || token?.tipo === "CONFIRMAR_NOVO_EMAIL";
  if (!token || !tipoValido || !token.valido(agora)) throw new TokenInvalido();

  const usuario = await d.usuarios.buscarPorUuid(token.usuarioUuid);
  if (!usuario) throw new TokenInvalido();

  if (token.tipo === "CONFIRMAR_NOVO_EMAIL") {
    if (!token.emailNovo) throw new TokenInvalido();
    const emailAnterior = usuario.email;
    usuario.alterarEmail(Email.criar(token.emailNovo));
    try {
      await d.usuarios.salvar(usuario);
    } catch (erro) {
      if (erro instanceof EmailJaCadastrado) throw new EmailIndisponivel();
      throw erro;
    }
    token.marcarUsado(agora);
    await d.tokens.salvar(token);
    try {
      await d.email.enviar({
        para: emailAnterior,
        assunto: "Seu e-mail na EloFit foi alterado",
        texto: "O e-mail da sua conta EloFit foi trocado. Se não foi você, entre em contato com a gente.",
      });
    } catch {
      // O aviso é melhor esforço: a troca já está valendo.
    }
    return;
  }

  token.marcarUsado(agora);
  usuario.confirmarEmail(agora);
  await d.tokens.salvar(token);
  await d.usuarios.salvar(usuario);
}

/**
 * Reenvio de confirmação. A resposta é sempre a mesma, exista ou não a conta,
 * e além do limite o envio é silencioso (RN-03.3: não revelar contas).
 */
export async function reenviarConfirmacao(d: DependenciasIdentidade, emailBruto: string): Promise<void> {
  const email = Email.criar(emailBruto);
  const usuario = await d.usuarios.buscarPorEmail(email.valor);
  if (!usuario || usuario.emailConfirmado || !usuario.senhaHash) return;

  const desde = new Date(d.relogio.agora().getTime() - MS_POR_HORA);
  const recentes = await d.tokens.contarCriadosDesde(usuario.uuid, "CONFIRMAR_EMAIL", desde);
  if (recentes >= LIMITE_REENVIOS_POR_HORA) return;

  await enviarConfirmacao(d, usuario.uuid, usuario.email);
}
