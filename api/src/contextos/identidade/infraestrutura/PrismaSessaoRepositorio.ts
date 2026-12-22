import type { PrismaClient } from "@prisma/client";
import type { SessaoRepositorio } from "../dominio/repositorios.js";
import { Sessao, type MotivoRevogacao } from "../dominio/Sessao.js";
import { uuidParaBytes, bytesParaUuid } from "../../../compartilhado/infraestrutura/prisma/uuid.js";

export function criarPrismaSessaoRepositorio(banco: PrismaClient): SessaoRepositorio {
  return {
    async buscarPorUuid(uuid) {
      const linha = await banco.sessao.findUnique({
        where: { uuid: uuidParaBytes(uuid) },
        include: { usuario: { select: { uuid: true } } },
      });
      if (!linha) return null;
      return Sessao.reidratar({
        uuid: bytesParaUuid(linha.uuid),
        usuarioUuid: bytesParaUuid(linha.usuario.uuid),
        criadaEm: linha.criadaEm,
        ultimoUsoEm: linha.ultimoUsoEm,
        expiraAbsolutaEm: linha.expiraAbsolutaEm,
        revogadaEm: linha.revogadaEm,
        motivoRevogacao: linha.motivoRevogacao as MotivoRevogacao | null,
        userAgentResumo: linha.userAgentResumo,
        ipHash: linha.ipHash,
      });
    },

    async salvar(sessao) {
      const d = sessao.paraDados();
      const uuid = uuidParaBytes(d.uuid);
      const estado = {
        ultimoUsoEm: d.ultimoUsoEm,
        revogadaEm: d.revogadaEm,
        motivoRevogacao: d.motivoRevogacao,
      };
      await banco.sessao.upsert({
        where: { uuid },
        create: {
          uuid,
          usuario: { connect: { uuid: uuidParaBytes(d.usuarioUuid) } },
          criadaEm: d.criadaEm,
          expiraAbsolutaEm: d.expiraAbsolutaEm,
          userAgentResumo: d.userAgentResumo,
          ipHash: d.ipHash,
          ...estado,
        },
        update: estado,
      });
    },

    async criarRefresh(sessaoUuid, tokenHash, agora) {
      await banco.refreshToken.create({
        data: { sessao: { connect: { uuid: uuidParaBytes(sessaoUuid) } }, tokenHash, emitidoEm: agora },
      });
    },

    async buscarRefresh(tokenHash) {
      const linha = await banco.refreshToken.findUnique({
        where: { tokenHash },
        include: { sessao: { select: { uuid: true } } },
      });
      if (!linha) return null;
      return { sessaoUuid: bytesParaUuid(linha.sessao.uuid), usado: linha.usadoEm !== null };
    },

    async marcarRefreshUsado(tokenHash, agora) {
      // Atualização condicional: só uma requisição concorrente consegue marcar o token.
      const resultado = await banco.refreshToken.updateMany({
        where: { tokenHash, usadoEm: null },
        data: { usadoEm: agora },
      });
      return resultado.count === 1;
    },

    async revogarTodasDoUsuario(usuarioUuid, motivo, agora) {
      await banco.sessao.updateMany({
        where: { usuario: { uuid: uuidParaBytes(usuarioUuid) }, revogadaEm: null },
        data: { revogadaEm: agora, motivoRevogacao: motivo },
      });
    },
  };
}
