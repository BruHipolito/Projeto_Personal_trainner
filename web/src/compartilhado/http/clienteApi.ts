import { URL_API } from "../../configuracao";
import { criarClienteHttp } from "./clienteHttp";

/** Access token fica só em memória (architecture §12). */
let tokenEmMemoria: string | null = null;

export function definirToken(token: string | null): void {
  tokenEmMemoria = token;
}

/** Renova o access token pelo cookie httpOnly. Sem cookie válido, a sessão acabou. */
async function renovarPeloCookie(): Promise<string | null> {
  try {
    const resposta = await clienteApi.post<{ accessToken: string }>("/auth/refresh", undefined, { semAutenticacao: true });
    definirToken(resposta.accessToken);
    return resposta.accessToken;
  } catch {
    definirToken(null);
    return null;
  }
}

export const clienteApi = criarClienteHttp({
  baseUrl: URL_API,
  obterToken: () => tokenEmMemoria,
  renovarToken: renovarPeloCookie,
});

/** Usado na abertura da página para restaurar a sessão. */
export const restaurarSessao = renovarPeloCookie;
