import { describe, expect, it, beforeAll, afterAll, beforeEach } from "vitest";
import { Prisma, PrismaClient } from "@prisma/client";

/**
 * Registros ativos/vigentes por tabela auxiliar (data-modeling.md, "Tabelas auxiliares").
 * Roda só com DATABASE_URL apontando para um banco de teste com as migrations aplicadas.
 * Cada teste apaga os dados antes de rodar.
 */
const URL_BANCO = process.env["DATABASE_URL"];
const executar = URL_BANCO?.includes("teste") ? describe : describe.skip;

function uuid(n: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array(Buffer.from(n.toString(16).padStart(32, "0"), "hex"));
}

async function codigoDeErro(promessa: Promise<unknown>): Promise<string | null> {
  try {
    await promessa;
    return null;
  } catch (erro) {
    return erro instanceof Prisma.PrismaClientKnownRequestError ? erro.code : "DESCONHECIDO";
  }
}

executar("tabelas auxiliares de ativos contra MySQL", () => {
  let banco: PrismaClient;

  beforeAll(() => {
    banco = new PrismaClient({ datasourceUrl: URL_BANCO ?? "" });
  });

  afterAll(async () => {
    await banco.$disconnect();
  });

  beforeEach(async () => {
    // Ordem respeita as chaves estrangeiras (RESTRICT em vinculos.codigo_id).
    await banco.consentimentoVigente.deleteMany();
    await banco.vinculoAtivo.deleteMany();
    await banco.codigoVinculoAtivo.deleteMany();
    await banco.vinculo.deleteMany();
    await banco.codigoVinculo.deleteMany();
    await banco.consentimento.deleteMany();
    await banco.usuario.deleteMany();
  });

  async function criarPersonal(n: number, email: string) {
    const usuario = await banco.usuario.create({
      data: { uuid: uuid(n), papel: "PERSONAL", nome: "Personal Teste", email },
    });
    await banco.personal.create({ data: { usuarioId: usuario.id } });
    return usuario.id;
  }

  async function criarAluno(n: number, email: string) {
    const usuario = await banco.usuario.create({
      data: { uuid: uuid(n), papel: "ALUNO", nome: "Aluno Teste", email },
    });
    return usuario.id;
  }

  async function criarCodigo(personalId: bigint, codigo: string) {
    return banco.codigoVinculo.create({ data: { personalId, codigo } });
  }

  async function criarVinculo(personalId: bigint, alunoId: bigint, codigoId: bigint, n: number) {
    return banco.vinculo.create({
      data: { uuid: uuid(n), personalId, alunoId, codigoId, iniciadoEm: new Date("2026-06-01T12:00:00Z") },
    });
  }

  async function criarConsentimento(alunoId: bigint) {
    return banco.consentimento.create({
      data: {
        alunoId,
        tipo: "DADOS_SAUDE_E_COMPARTILHAMENTO",
        versaoTexto: "2026-01",
        concedidoEm: new Date("2026-06-01T12:00:00Z"),
      },
    });
  }

  describe("um código ativo por personal (RN-04.1, RN-04.5)", () => {
    it("ativa um código e impede um segundo código ativo do mesmo personal", async () => {
      const personalId = await criarPersonal(1, "p1@teste.com");
      const c1 = await criarCodigo(personalId, "AAAA1111");
      const c2 = await criarCodigo(personalId, "BBBB2222");
      await banco.codigoVinculoAtivo.create({ data: { personalId, codigoId: c1.id } });
      expect(await codigoDeErro(banco.codigoVinculoAtivo.create({ data: { personalId, codigoId: c2.id } }))).toBe("P2002");
    });

    it("não aceita ativar código de outro personal (FK composta)", async () => {
      const personalA = await criarPersonal(1, "pa@teste.com");
      const personalB = await criarPersonal(2, "pb@teste.com");
      const codigoDeA = await criarCodigo(personalA, "CCCC3333");
      expect(
        await codigoDeErro(banco.codigoVinculoAtivo.create({ data: { personalId: personalB, codigoId: codigoDeA.id } })),
      ).toBe("P2003");
    });

    it("desativar (apagar a linha) libera a troca por um código novo", async () => {
      const personalId = await criarPersonal(1, "p1@teste.com");
      const c1 = await criarCodigo(personalId, "AAAA1111");
      const c2 = await criarCodigo(personalId, "BBBB2222");
      await banco.codigoVinculoAtivo.create({ data: { personalId, codigoId: c1.id } });
      // RN-04.5: gerar código novo revoga o anterior, na mesma transação.
      await banco.$transaction([
        banco.codigoVinculo.update({ where: { id: c1.id }, data: { revogadoEm: new Date() } }),
        banco.codigoVinculoAtivo.delete({ where: { personalId } }),
        banco.codigoVinculoAtivo.create({ data: { personalId, codigoId: c2.id } }),
      ]);
      const ativos = await banco.codigoVinculoAtivo.findMany({ where: { personalId } });
      expect(ativos.map((a) => a.codigoId)).toEqual([c2.id]);
    });

    it("apagar o código remove o registro ativo (cascata)", async () => {
      const personalId = await criarPersonal(1, "p1@teste.com");
      const c1 = await criarCodigo(personalId, "AAAA1111");
      await banco.codigoVinculoAtivo.create({ data: { personalId, codigoId: c1.id } });
      await banco.codigoVinculo.delete({ where: { id: c1.id } });
      expect(await banco.codigoVinculoAtivo.count()).toBe(0);
    });
  });

  describe("um vínculo ativo por aluno (RN-05.2)", () => {
    it("impede um segundo vínculo ativo para o mesmo aluno", async () => {
      const personalId = await criarPersonal(1, "p1@teste.com");
      const alunoId = await criarAluno(2, "a1@teste.com");
      const c1 = await criarCodigo(personalId, "AAAA1111");
      const c2 = await criarCodigo(personalId, "BBBB2222");
      const v1 = await criarVinculo(personalId, alunoId, c1.id, 11);
      const v2 = await criarVinculo(personalId, alunoId, c2.id, 12);
      await banco.vinculoAtivo.create({ data: { alunoId, vinculoId: v1.id } });
      expect(await codigoDeErro(banco.vinculoAtivo.create({ data: { alunoId, vinculoId: v2.id } }))).toBe("P2002");
    });

    it("não aceita ativar vínculo de outro aluno (FK composta)", async () => {
      const personalId = await criarPersonal(1, "p1@teste.com");
      const alunoA = await criarAluno(2, "a1@teste.com");
      const alunoB = await criarAluno(3, "a2@teste.com");
      const c1 = await criarCodigo(personalId, "AAAA1111");
      const vDeA = await criarVinculo(personalId, alunoA, c1.id, 11);
      expect(await codigoDeErro(banco.vinculoAtivo.create({ data: { alunoId: alunoB, vinculoId: vDeA.id } }))).toBe("P2003");
    });

    it("encerrar o vínculo (apagar a linha) permite novo vínculo ativo", async () => {
      const personalId = await criarPersonal(1, "p1@teste.com");
      const alunoId = await criarAluno(2, "a1@teste.com");
      const c1 = await criarCodigo(personalId, "AAAA1111");
      const c2 = await criarCodigo(personalId, "BBBB2222");
      const v1 = await criarVinculo(personalId, alunoId, c1.id, 11);
      const v2 = await criarVinculo(personalId, alunoId, c2.id, 12);
      await banco.vinculoAtivo.create({ data: { alunoId, vinculoId: v1.id } });
      await banco.$transaction([
        banco.vinculo.update({ where: { id: v1.id }, data: { encerradoEm: new Date(), motivoEncerramento: "TROCA_DE_PERSONAL" } }),
        banco.vinculoAtivo.delete({ where: { alunoId } }),
        banco.vinculoAtivo.create({ data: { alunoId, vinculoId: v2.id } }),
      ]);
      expect((await banco.vinculoAtivo.findUniqueOrThrow({ where: { alunoId } })).vinculoId).toBe(v2.id);
    });
  });

  describe("um consentimento vigente por aluno (RN-07.2, RN-08.2)", () => {
    it("impede dois consentimentos vigentes para o mesmo aluno", async () => {
      const alunoId = await criarAluno(2, "a1@teste.com");
      const k1 = await criarConsentimento(alunoId);
      const k2 = await criarConsentimento(alunoId);
      await banco.consentimentoVigente.create({ data: { alunoId, consentimentoId: k1.id } });
      expect(
        await codigoDeErro(banco.consentimentoVigente.create({ data: { alunoId, consentimentoId: k2.id } })),
      ).toBe("P2002");
    });

    it("revogar (apagar a linha) e apagar o consentimento não deixam registro órfão", async () => {
      const alunoId = await criarAluno(2, "a1@teste.com");
      const k1 = await criarConsentimento(alunoId);
      await banco.consentimentoVigente.create({ data: { alunoId, consentimentoId: k1.id } });
      await banco.consentimento.delete({ where: { id: k1.id } });
      expect(await banco.consentimentoVigente.count()).toBe(0);
    });
  });
});
