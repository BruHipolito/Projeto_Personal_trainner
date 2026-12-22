import { HORAS_CONFIRMACAO_EMAIL } from "../../../../configuracao/constantes.js";
import { Email } from "../../dominio/Email.js";
import { TokenAcao } from "../../dominio/TokenAcao.js";
import { ContaBloqueada, CredenciaisInvalidas, EmailFixoGoogle, EmailIndisponivel, SenhaAtualIncorreta } from "../../dominio/erros.js";
import type { DependenciasIdentidade } from "../portas/servicos.js";

const MS_POR_HORA = 3_600_000;

/**
 * UC-17 (trocar e-mail). Exige a senha atual (RN-17.1). Contas Google não trocam e-mail (RN-17.4).
 * O novo e-mail só vale depois de confirmado (RN-17.3). A mensagem de indisponível não revela contas (E-17.2).
 */
export async function solicitarTrocaEmail(
  d: DependenciasIdentidade,
  entrada: { usuarioUuid: string; senhaAtual: string; novoEmail: string },
): Promise<void> {
  const agora = d.relogio.agora();
  const usuario = await d.usuarios.buscarPorUuid(entrada.usuarioUuid);
  if (!usuario) throw new CredenciaisInvalidas();
  if (usuario.googleSub) throw new EmailFixoGoogle();
  if (!usuario.senhaHash) throw new CredenciaisInvalidas();
  if (usuario.bloqueadoEm(agora)) throw new ContaBloqueada(usuario.minutosDeBloqueioRestantes(agora));

  if (!(await d.hasher.comparar(entrada.senhaAtual, usuario.senhaHash))) {
    usuario.registrarFalhaLogin(agora);
    await d.usuarios.salvar(usuario);
    throw new SenhaAtualIncorreta();
  }

  const novo = Email.criar(entrada.novoEmail);
  if (novo.valor === usuario.email || (await d.usuarios.buscarPorEmail(novo.valor))) throw new EmailIndisponivel();

  const { valor, hash } = d.ids.tokenOpaco();
  await d.tokens.salvar(
    TokenAcao.novo({
      usuarioUuid: usuario.uuid,
      tipo: "CONFIRMAR_NOVO_EMAIL",
      tokenHash: hash,
      validadeMs: HORAS_CONFIRMACAO_EMAIL * MS_POR_HORA,
      agora,
      emailNovo: novo.valor,
    }),
  );
  await d.email.enviar({
    para: novo.valor,
    assunto: "Confirme seu novo e-mail na EloFit",
    texto: `Para usar este e-mail na EloFit, acesse: ${d.origemFront}/confirmar-email?token=${valor}\nO link vale por ${HORAS_CONFIRMACAO_EMAIL} horas e funciona uma vez.`,
  });
}

