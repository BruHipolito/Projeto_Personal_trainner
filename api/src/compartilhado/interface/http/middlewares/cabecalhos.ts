import type { RequestHandler } from "express";

/**
 * Cabeçalhos de toda resposta da API (architecture §5.7 e §10.4).
 * Respostas da API nunca são armazenadas em cache por padrão.
 * Recursos públicos, como o catálogo, sobrescrevem isso nas próprias rotas.
 */
export function criarCabecalhosPadrao(versaoApi: string): RequestHandler {
  return (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Versao-Api", versaoApi);
    next();
  };
}
