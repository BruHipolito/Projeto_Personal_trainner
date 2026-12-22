import { Writable } from "node:stream";
import { describe, expect, it } from "vitest";
import { criarLogger } from "../../../src/compartilhado/infraestrutura/logger/logger.js";

function capturarLog(): { logger: ReturnType<typeof criarLogger>; saida: () => string } {
  const linhas: string[] = [];
  const destino = new Writable({
    write(chunk, _enc, cb) {
      linhas.push(chunk.toString());
      cb();
    },
  });
  return { logger: criarLogger({ destino }), saida: () => linhas.join("") };
}

describe("redação de dados sensíveis no log (architecture §5.7)", () => {
  it("substitui senha, token e descrição de relato por [REDIGIDO]", () => {
    const { logger, saida } = capturarLog();
    logger.info({ senha: "minha-senha", token: "abc", descricao: "dor no joelho", usuario: "ok" }, "teste");
    const registro = saida();
    expect(registro).not.toContain("minha-senha");
    expect(registro).not.toContain("dor no joelho");
    expect(registro).toContain("[REDIGIDO]");
    expect(registro).toContain('"usuario":"ok"');
  });

  it("redige campos de questionário e restrições em objetos aninhados", () => {
    const { logger, saida } = capturarLog();
    logger.info({ dados: { restricoesTexto: "hérnia", questionario: { peso: 80 } } }, "teste");
    expect(saida()).not.toContain("hérnia");
  });

  it("redige cabeçalho de autorização e cookie", () => {
    const { logger, saida } = capturarLog();
    logger.info({ req: { headers: { authorization: "Bearer xyz", cookie: "rt=123" } } }, "teste");
    expect(saida()).not.toContain("Bearer xyz");
    expect(saida()).not.toContain("rt=123");
  });
});
