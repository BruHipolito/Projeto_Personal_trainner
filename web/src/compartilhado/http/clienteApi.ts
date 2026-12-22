import { URL_API } from "../../configuracao";
import { criarClienteHttp } from "./clienteHttp";

/** Access token fica só em memória (architecture §12). */
let tokenEmMemoria: string | null = null;

export function definirToken(token: string | null): void {
  tokenEmMemoria = token;
}

export const clienteApi = criarClienteHttp({
  baseUrl: URL_API,
  obterToken: () => tokenEmMemoria,
  renovarToken: async () => {
    // O endpoint de refresh será implementado nas fases de identidade (Fase 1).
    // Até lá, não há sessão para renovar.
    return null;
  },
});
