import { Router } from "express";

/**
 * Rotas de operação (architecture §10.3).
 * - /saude: o processo está vivo. Não toca no banco, para não derrubar o serviço por falha do banco.
 * - /saude/pronto: o banco responde. Usado pelo cron externo e pelo monitoramento.
 */

export type VerificarBanco = () => Promise<boolean>;

export function criarRotasSaude(verificarBanco: VerificarBanco): Router {
  const rotas = Router();

  rotas.get("/saude", (_req, res) => {
    res.json({ status: "ok" });
  });

  rotas.get("/saude/pronto", async (_req, res) => {
    const banco = await verificarBanco().catch(() => false);
    if (banco) {
      res.json({ status: "ok", banco: "ok" });
      return;
    }
    res.setHeader("Retry-After", "30");
    res.status(503).json({ status: "indisponivel", banco: "indisponivel" });
  });

  return rotas;
}
