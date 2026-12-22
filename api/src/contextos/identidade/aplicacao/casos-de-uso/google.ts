import { Email } from "../../dominio/Email.js";
import { Nome } from "../../dominio/Nome.js";
import { Usuario, type Papel } from "../../dominio/Usuario.js";
import { ContaGoogleNaoEncontrada, EmailJaCadastrado, GoogleEmailNaoVerificado, GoogleInvalido, TermosNaoAceitos, VincularComSenha } from "../../dominio/erros.js";
import { VERSAO_TERMOS } from "../../../../configuracao/constantes.js";
import type { DependenciasIdentidade } from "../portas/servicos.js";
import { abrirSessao, type ContextoRequisicao } from "./sessao.js";

/**
 * Login com Google (UC-03 alternativo). Só entra quem já tem conta vinculada ao Google.
 */
export async function entrarComGoogle(d: DependenciasIdentidade, idToken: string, contexto: ContextoRequisicao) {
  const identidade = await d.google.verificarIdToken(idToken);
  if (!identidade) throw new GoogleInvalido();

  const usuario = await d.usuarios.buscarPorGoogleSub(identidade.sub);
  if (!usuario) throw new ContaGoogleNaoEncontrada();
  return abrirSessao(d, usuario, contexto);
}

/**
 * Cadastro com Google (UC-02 alternativo). Cria a conta se não existir e já abre a sessão.
 * RN-02.6: e-mail de conta com senha exige entrar com a senha antes de vincular o Google.
 * E-02.6: Google sem e-mail verificado é recusado.
 */
export async function cadastrarComGoogle(
  d: DependenciasIdentidade,
  entrada: { idToken: string; papel: Papel; aceitouTermos: boolean },
  contexto: ContextoRequisicao,
) {
  const identidade = await d.google.verificarIdToken(entrada.idToken);
  if (!identidade) throw new GoogleInvalido();
  if (!identidade.emailVerificado) throw new GoogleEmailNaoVerificado();

  const existente = await d.usuarios.buscarPorGoogleSub(identidade.sub);
  if (existente) return abrirSessao(d, existente, contexto);

  const porEmail = await d.usuarios.buscarPorEmail(Email.criar(identidade.email).valor);
  if (porEmail) {
    if (porEmail.senhaHash) throw new VincularComSenha();
    throw new EmailJaCadastrado();
  }

  if (!entrada.aceitouTermos) throw new TermosNaoAceitos();

  const agora = d.relogio.agora();
  const nomeGoogle = identidade.nome.trim();
  const nomeLocal = identidade.email.split("@")[0] ?? "";
  const candidato = nomeGoogle.length >= 2 ? nomeGoogle : nomeLocal;
  const nome = Nome.criar(candidato.length >= 2 && candidato.length <= 100 ? candidato : "Conta EloFit");
  const usuario = Usuario.novo({
    uuid: d.ids.uuid(),
    papel: entrada.papel,
    nome,
    email: Email.criar(identidade.email),
    senhaHash: null,
    googleSub: identidade.sub,
    criadoEm: agora,
  });
  usuario.confirmarEmail(agora); // o Google já verificou o e-mail
  await d.usuarios.salvar(usuario);
  await d.usuarios.registrarTermos(usuario.uuid, [
    { tipo: "TERMOS_USO", versao: VERSAO_TERMOS, aceitoEm: agora },
    { tipo: "POLITICA_PRIVACIDADE", versao: VERSAO_TERMOS, aceitoEm: agora },
  ]);
  return abrirSessao(d, usuario, contexto);
}
