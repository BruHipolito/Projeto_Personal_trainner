import { ErroHttp } from "./clienteHttp";

/** Mensagens em pt-BR por `code` estável do Problem Details (architecture §12). */
const MENSAGENS: Record<string, string> = {
  "VALIDACAO.INVALIDA": "Revise os campos destacados.",
  "ROTA.NAO_ENCONTRADA": "Não encontramos o que você procurava.",
  "INTERNO.ERRO": "Algo deu errado do nosso lado. Tente de novo em instantes.",
  "IDENTIDADE.CREDENCIAIS_INVALIDAS": "E-mail ou senha incorretos.",
  "IDENTIDADE.CONTA_BLOQUEADA": "Conta temporariamente bloqueada por excesso de tentativas. Tente de novo em alguns minutos.",
  "IDENTIDADE.EMAIL_NAO_CONFIRMADO": "Confirme seu e-mail para entrar.",
  "IDENTIDADE.TOKEN_INVALIDO": "Este link expirou ou já foi usado. Solicite um novo.",
  "IDENTIDADE.SENHA_ATUAL_INCORRETA": "Senha atual incorreta.",
  "IDENTIDADE.SENHA_IGUAL_A_ANTERIOR": "A nova senha deve ser diferente da anterior.",
  "IDENTIDADE.EMAIL_INDISPONIVEL": "Não foi possível usar este e-mail.",
  "IDENTIDADE.EMAIL_FIXO_GOOGLE": "Contas criadas com Google não trocam de e-mail.",
  "IDENTIDADE.VINCULAR_COM_SENHA": "Já existe uma conta com este e-mail. Entre com sua senha para vincular o Google.",
  "IDENTIDADE.CONTA_NAO_ENCONTRADA": "Não encontramos uma conta com este Google. Crie uma conta primeiro.",
  "IDENTIDADE.GOOGLE_INVALIDO": "Não foi possível confirmar sua conta Google. Tente de novo.",
  "IDENTIDADE.GOOGLE_EMAIL_NAO_VERIFICADO": "Sua conta Google não tem um e-mail verificado.",
  "IDENTIDADE.TERMOS_NAO_ACEITOS": "Aceite os Termos de Uso e a Política de Privacidade para continuar.",
  "IDENTIDADE.EMAIL_JA_CADASTRADO": "Já existe uma conta com este e-mail. Deseja entrar?",
  "IDENTIDADE.SESSAO_INVALIDA": "Sua sessão expirou. Entre novamente.",
  "AUTENTICACAO.NAO_AUTENTICADO": "Entre para continuar.",
  "LIMITE.EXCEDIDO": "Muitas tentativas. Aguarde alguns minutos e tente de novo.",
};

const PADRAO = "Algo deu errado. Tente de novo.";
const SEM_CONEXAO = "Sem conexão. Verifique sua internet e tente de novo.";

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroHttp) return MENSAGENS[erro.codigo] ?? PADRAO;
  if (erro instanceof TypeError) return SEM_CONEXAO;
  return PADRAO;
}

/** Código de erro do servidor, se houver (para decidir o que a tela faz). */
export function codigoDeErro(erro: unknown): string | null {
  return erro instanceof ErroHttp ? erro.codigo : null;
}
