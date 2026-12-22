import { ErroHttp } from "./clienteHttp";

/** Mensagens em pt-BR por `code` estável do Problem Details (architecture §12). */
const MENSAGENS: Record<string, string> = {
  "VALIDACAO.INVALIDA": "Revise os campos destacados.",
  "ROTA.NAO_ENCONTRADA": "Não encontramos o que você procurava.",
  "INTERNO.ERRO": "Algo deu errado do nosso lado. Tente de novo em instantes.",
};

const PADRAO = "Algo deu errado. Tente de novo.";
const SEM_CONEXAO = "Sem conexão. Verifique sua internet e tente de novo.";

export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof ErroHttp) return MENSAGENS[erro.codigo] ?? PADRAO;
  if (erro instanceof TypeError) return SEM_CONEXAO;
  return PADRAO;
}
