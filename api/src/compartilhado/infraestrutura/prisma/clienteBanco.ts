import { PrismaClient } from "@prisma/client";

/**
 * Cliente Prisma único por processo (architecture §4.2, §9.6).
 * O limite de conexões (connection_limit=5) vem da DATABASE_URL, conforme o plano de hospedagem.
 */
export function criarClienteBanco(urlBanco: string): PrismaClient {
  return new PrismaClient({ datasourceUrl: urlBanco });
}

/** Retorna verdadeiro se o banco responde a uma consulta trivial. */
export async function bancoDisponivel(cliente: PrismaClient): Promise<boolean> {
  try {
    await cliente.$queryRaw`SELECT 1`;
    return true;
  } catch {
    return false;
  }
}
