import type { Express } from "express";
import type { Logger } from "pino";
import type { PrismaClient } from "@prisma/client";
import type { Configuracao } from "../configuracao/env.js";
import { criarApp } from "../app.js";
import { criarLogger } from "../compartilhado/infraestrutura/logger/logger.js";
import { bancoDisponivel, criarClienteBanco } from "../compartilhado/infraestrutura/prisma/clienteBanco.js";
import { relogioSistema } from "../compartilhado/infraestrutura/RelogioSistema.js";
import { criarModuloIdentidade } from "../contextos/identidade/index.js";
import { criarPrismaUsuarioRepositorio } from "../contextos/identidade/infraestrutura/PrismaUsuarioRepositorio.js";
import { criarPrismaSessaoRepositorio } from "../contextos/identidade/infraestrutura/PrismaSessaoRepositorio.js";
import { criarPrismaTokenAcaoRepositorio } from "../contextos/identidade/infraestrutura/PrismaTokenAcaoRepositorio.js";
import { criarBcryptHasher } from "../contextos/identidade/infraestrutura/BcryptHasher.js";
import { criarJoseTokenAcesso } from "../contextos/identidade/infraestrutura/JoseTokenAcesso.js";
import { criarResendEmailAdaptador } from "../contextos/identidade/infraestrutura/ResendEmailAdaptador.js";
import { criarGoogleAuthJose } from "../contextos/identidade/infraestrutura/GoogleAuthJose.js";
import { geradorCriptografico } from "../contextos/identidade/infraestrutura/GeradorCriptografico.js";

/**
 * Composição (architecture §2.1): o único lugar que conhece todas as camadas
 * e faz a injeção de dependências. Nenhum outro módulo cria adaptadores.
 */

export type Dependencias = {
  logger: Logger;
  banco: PrismaClient;
  app: Express;
};

/** Custo do bcrypt (RN-02.3). */
const CUSTO_BCRYPT = 12;

export function montarDependencias(config: Configuracao, versaoApi: string): Dependencias {
  const logger = criarLogger({ nivel: config.NODE_ENV === "test" ? "silent" : "info" });
  const banco = criarClienteBanco(config.DATABASE_URL);

  const identidade = criarModuloIdentidade({
    usuarios: criarPrismaUsuarioRepositorio(banco),
    sessoes: criarPrismaSessaoRepositorio(banco),
    tokens: criarPrismaTokenAcaoRepositorio(banco),
    hasher: criarBcryptHasher(CUSTO_BCRYPT),
    acesso: criarJoseTokenAcesso(config.JWT_CHAVES, config.JWT_CHAVE_ATIVA),
    email: criarResendEmailAdaptador({ apiKey: config.RESEND_API_KEY, remetente: config.EMAIL_REMETENTE }),
    google: criarGoogleAuthJose(config.GOOGLE_CLIENT_ID),
    ids: geradorCriptografico,
    relogio: relogioSistema,
    origemFront: config.ORIGEM_FRONT,
  });

  const app = criarApp({
    origemFront: config.ORIGEM_FRONT,
    versaoApi,
    logger,
    verificarBanco: () => bancoDisponivel(banco),
    rotasApi: identidade.rotas,
  });
  return { logger, banco, app };
}
