import type { PrismaClient } from "@prisma/client";
import type { TokenAcaoRepositorio } from "../dominio/repositorios.js";
import { TokenAcao, type TipoTokenAcao } from "../dominio/TokenAcao.js";
import { uuidParaBytes, bytesParaUuid } from "../../../compartilhado/infraestrutura/prisma/uuid.js";

export function criarPrismaTokenAcaoRepositorio(banco: PrismaClient): TokenAcaoRepositorio {
  return {
    async salvar(token) {
      const d = token.paraDados();
      await banco.tokenAcao.upsert({
        where: { tokenHash: d.tokenHash },
        create: {
          usuario: { connect: { uuid: uuidParaBytes(d.usuarioUuid) } },
          tipo: d.tipo,
          tokenHash: d.tokenHash,
          expiraEm: d.expiraEm,
          usadoEm: d.usadoEm,
          criadoEm: d.criadoEm,
          emailNovo: d.emailNovo,
        },
        update: { usadoEm: d.usadoEm },
      });
    },

    async buscarPorHash(tokenHash) {
      const linha = await banco.tokenAcao.findUnique({
        where: { tokenHash },
        include: { usuario: { select: { uuid: true } } },
      });
      if (!linha) return null;
      return TokenAcao.reidratar({
        usuarioUuid: bytesParaUuid(linha.usuario.uuid),
        tipo: linha.tipo as TipoTokenAcao,
        tokenHash: linha.tokenHash,
        expiraEm: linha.expiraEm,
        usadoEm: linha.usadoEm,
        criadoEm: linha.criadoEm,
        emailNovo: linha.emailNovo,
      });
    },

    contarCriadosDesde(usuarioUuid, tipo, desde) {
      return banco.tokenAcao.count({
        where: { usuario: { uuid: uuidParaBytes(usuarioUuid) }, tipo, criadoEm: { gte: desde } },
      });
    },
  };
}
