import type { RequestHandler } from "express";
import type { ClaimsAcesso, DependenciasIdentidade } from "../../aplicacao/portas/servicos.js";
import { autenticarAcesso } from "../../aplicacao/casos-de-uso/sessao.js";
import { NaoAutenticado } from "../../dominio/erros.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      autenticacao?: ClaimsAcesso;
    }
  }
}

/**
 * AutenticadoGuard (architecture §5.6): valida o Bearer e confirma no banco que a sessão `sid` está ativa.
 */
export function exigirAutenticacao(d: DependenciasIdentidade): RequestHandler {
  return async (req, _res, next) => {
    const cabecalho = req.headers.authorization ?? "";
    const token = cabecalho.startsWith("Bearer ") ? cabecalho.slice(7) : null;
    if (!token) return next(new NaoAutenticado());

    const claims = await autenticarAcesso(d, token);
    if (!claims) return next(new NaoAutenticado());

    req.autenticacao = claims;
    next();
  };
}
