import type { Express } from "express";
import type { Logger } from "pino";
import type { PrismaClient } from "@prisma/client";
import type { Configuracao } from "../configuracao/env.js";
import { criarApp } from "../app.js";
import { criarLogger } from "../compartilhado/infraestrutura/logger/logger.js";
import { bancoDisponivel, criarClienteBanco } from "../compartilhado/infraestrutura/prisma/clienteBanco.js";

/**
 * Composição (architecture §2.1): o único lugar que conhece todas as camadas
 * e faz a injeção de dependências. Nenhum outro módulo cria adaptadores.
 */

export type Dependencias = {
  logger: Logger;
  banco: PrismaClient;
  app: Express;
};

export function montarDependencias(config: Configuracao, versaoApi: string): Dependencias {
  const logger = criarLogger({ nivel: config.NODE_ENV === "test" ? "silent" : "info" });
  const banco = criarClienteBanco(config.DATABASE_URL);
  const app = criarApp({
    origemFront: config.ORIGEM_FRONT,
    versaoApi,
    logger,
    verificarBanco: () => bancoDisponivel(banco),
  });
  return { logger, banco, app };
}
