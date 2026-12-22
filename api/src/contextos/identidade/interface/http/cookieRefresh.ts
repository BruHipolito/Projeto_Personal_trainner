import type { Request, Response } from "express";
import { DIAS_SESSAO_ABSOLUTA } from "../../../../configuracao/constantes.js";

/**
 * Refresh token em cookie httpOnly, Secure, SameSite=Strict, Path=/api/v1/auth (architecture §5.1).
 * Nunca fica acessível ao JavaScript da página.
 */
export const NOME_COOKIE_REFRESH = "elofit_refresh";
const CAMINHO = "/api/v1/auth";
const MS_POR_DIA = 86_400_000;

export function definirCookieRefresh(res: Response, valor: string): void {
  res.cookie(NOME_COOKIE_REFRESH, valor, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    path: CAMINHO,
    maxAge: DIAS_SESSAO_ABSOLUTA * MS_POR_DIA,
  });
}

export function limparCookieRefresh(res: Response): void {
  res.clearCookie(NOME_COOKIE_REFRESH, { httpOnly: true, secure: true, sameSite: "strict", path: CAMINHO });
}

/** Lê o cookie do cabeçalho Cookie sem depender de middleware extra. */
export function lerCookieRefresh(req: Request): string | null {
  const cabecalho = req.headers.cookie;
  if (!cabecalho) return null;
  for (const par of cabecalho.split(";")) {
    const [nome, ...resto] = par.trim().split("=");
    if (nome === NOME_COOKIE_REFRESH && resto.length > 0) {
      const valor = decodeURIComponent(resto.join("="));
      return valor.length > 0 ? valor : null;
    }
  }
  return null;
}
