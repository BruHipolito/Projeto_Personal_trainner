import { Prisma, type PrismaClient } from "@prisma/client";
import type { UsuarioRepositorio } from "../dominio/repositorios.js";
import { Usuario, type Papel } from "../dominio/Usuario.js";
import { EmailJaCadastrado } from "../dominio/erros.js";
import { uuidParaBytes, bytesParaUuid } from "../../../compartilhado/infraestrutura/prisma/uuid.js";

type LinhaUsuario = {
  uuid: Uint8Array;
  papel: "PERSONAL" | "ALUNO";
  nome: string;
  email: string;
  senhaHash: string | null;
  googleSub: string | null;
  emailConfirmadoEm: Date | null;
  tentativasFalhas: number;
  bloqueadoAte: Date | null;
  senhaAlteradaEm: Date | null;
  criadoEm: Date;
};

function paraDominio(linha: LinhaUsuario): Usuario {
  return Usuario.reidratar({
    uuid: bytesParaUuid(linha.uuid),
    papel: linha.papel as Papel,
    nome: linha.nome,
    email: linha.email,
    senhaHash: linha.senhaHash,
    googleSub: linha.googleSub,
    emailConfirmadoEm: linha.emailConfirmadoEm,
    tentativasFalhas: linha.tentativasFalhas,
    bloqueadoAte: linha.bloqueadoAte,
    senhaAlteradaEm: linha.senhaAlteradaEm,
    criadoEm: linha.criadoEm,
  });
}

const CAMPOS = {
  papel: true, nome: true, email: true, senhaHash: true, googleSub: true, emailConfirmadoEm: true,
  tentativasFalhas: true, bloqueadoAte: true, senhaAlteradaEm: true, criadoEm: true,
} as const;

export function criarPrismaUsuarioRepositorio(banco: PrismaClient): UsuarioRepositorio {
  return {
    async buscarPorEmail(email) {
      const linha = await banco.usuario.findUnique({ where: { email }, select: { uuid: true, ...CAMPOS } });
      return linha ? paraDominio(linha) : null;
    },

    async buscarPorGoogleSub(googleSub) {
      const linha = await banco.usuario.findUnique({ where: { googleSub }, select: { uuid: true, ...CAMPOS } });
      return linha ? paraDominio(linha) : null;
    },

    async buscarPorUuid(uuid) {
      const linha = await banco.usuario.findUnique({ where: { uuid: uuidParaBytes(uuid) }, select: { uuid: true, ...CAMPOS } });
      return linha ? paraDominio(linha) : null;
    },

    async salvar(usuario) {
      const d = usuario.paraDados();
      const uuid = uuidParaBytes(d.uuid);
      const dados = {
        papel: d.papel,
        nome: d.nome,
        email: d.email,
        senhaHash: d.senhaHash,
        googleSub: d.googleSub,
        emailConfirmadoEm: d.emailConfirmadoEm,
        tentativasFalhas: d.tentativasFalhas,
        bloqueadoAte: d.bloqueadoAte,
        senhaAlteradaEm: d.senhaAlteradaEm,
      };
      try {
        await banco.usuario.upsert({
          where: { uuid },
          create: { uuid, ...dados, criadoEm: d.criadoEm },
          update: dados,
        });
      } catch (erro) {
        // Corrida no índice único de e-mail (RN-02.1).
        if (erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === "P2002") throw new EmailJaCadastrado();
        throw erro;
      }
    },

    async registrarTermos(usuarioUuid, aceites) {
      const usuario = await banco.usuario.findUniqueOrThrow({ where: { uuid: uuidParaBytes(usuarioUuid) }, select: { id: true } });
      await banco.termoAceite.createMany({
        data: aceites.map((a) => ({ usuarioId: usuario.id, tipo: a.tipo, versaoTexto: a.versao, aceitoEm: a.aceitoEm })),
        skipDuplicates: true,
      });
    },
  };
}
