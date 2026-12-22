import request from "supertest";
import { describe, expect, it } from "vitest";
import express from "express";
import { criarApp } from "../../src/app.js";
import { criarLogger } from "../../src/compartilhado/infraestrutura/logger/logger.js";
import { ErroDominio } from "../../src/compartilhado/dominio/erros/erros.js";
import { criarManipuladorDeErros } from "../../src/compartilhado/interface/http/erros/manipuladorDeErros.js";
import { validar } from "../../src/compartilhado/interface/http/middlewares/validar.js";
import { z } from "zod";

const ORIGEM = "http://localhost:5173";

function appCom(banco: boolean | "erro") {
  return criarApp({
    origemFront: ORIGEM,
    versaoApi: "0.1.0-teste",
    logger: criarLogger({ nivel: "silent" }),
    verificarBanco: () => {
      if (banco === "erro") return Promise.reject(new Error("falha de rede"));
      return Promise.resolve(banco);
    },
  });
}

describe("GET /saude", () => {
  it("responde 200 mesmo com o banco fora (processo vivo, sem tocar no banco)", async () => {
    const res = await request(appCom(false)).get("/saude");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });
});

describe("GET /saude/pronto", () => {
  it("responde 200 quando o banco está disponível", async () => {
    const res = await request(appCom(true)).get("/saude/pronto");
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ok", banco: "ok" });
  });

  it("responde 503 com Retry-After quando o banco falha", async () => {
    const res = await request(appCom(false)).get("/saude/pronto");
    expect(res.status).toBe(503);
    expect(res.headers["retry-after"]).toBe("30");
  });

  it("trata exceção do verificador como banco indisponível", async () => {
    const res = await request(appCom("erro")).get("/saude/pronto");
    expect(res.status).toBe(503);
  });
});

describe("cabeçalhos de toda resposta", () => {
  it("envia Cache-Control no-store, versão da API e ausência de X-Powered-By", async () => {
    const res = await request(appCom(true)).get("/saude");
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(res.headers["x-versao-api"]).toBe("0.1.0-teste");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });

  it("envia HSTS e Referrer-Policy do helmet", async () => {
    const res = await request(appCom(true)).get("/saude");
    expect(res.headers["strict-transport-security"]).toContain("max-age=31536000");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
  });

  it("gera X-Request-Id quando não recebe um", async () => {
    const res = await request(appCom(true)).get("/saude");
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("reaproveita X-Request-Id recebido do cliente", async () => {
    const res = await request(appCom(true)).get("/saude").set("X-Request-Id", "abc-123");
    expect(res.headers["x-request-id"]).toBe("abc-123");
  });

  it("ignora X-Request-Id absurdamente longo e gera outro", async () => {
    const res = await request(appCom(true)).get("/saude").set("X-Request-Id", "x".repeat(200));
    expect(res.headers["x-request-id"]).not.toBe("x".repeat(200));
  });
});

describe("CORS", () => {
  it("libera a origem do front", async () => {
    const res = await request(appCom(true)).get("/saude").set("Origin", ORIGEM);
    expect(res.headers["access-control-allow-origin"]).toBe(ORIGEM);
    expect(res.headers["access-control-allow-credentials"]).toBe("true");
  });

  it("nunca devolve uma origem estranha; o navegador bloqueia a diferença", async () => {
    const res = await request(appCom(true)).get("/saude").set("Origin", "https://atacante.exemplo");
    expect(res.headers["access-control-allow-origin"]).not.toBe("https://atacante.exemplo");
    expect(res.headers["access-control-allow-origin"]).not.toBe("*");
  });
});

describe("erros em Problem Details (RFC 9457)", () => {
  it("rota inexistente responde 404 em application/problem+json", async () => {
    const res = await request(appCom(true)).get("/nao-existe");
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toContain("application/problem+json");
    expect(res.body).toMatchObject({
      status: 404,
      code: "ROTA.NAO_ENCONTRADA",
      instance: "/nao-existe",
    });
    expect(res.body.requestId).toBeDefined();
  });

  it("erro de domínio mantém código e mensagem em português", async () => {
    const app = express();
    app.get("/dominio", () => {
      throw new ErroDominio("VINCULO.CODIGO_INVALIDO", "Código inválido. Confirme com seu personal.");
    });
    app.use(criarManipuladorDeErros(criarLogger({ nivel: "silent" })));
    const res = await request(app).get("/dominio");
    expect(res.status).toBe(422);
    expect(res.body).toMatchObject({
      code: "VINCULO.CODIGO_INVALIDO",
      detail: "Código inválido. Confirme com seu personal.",
      type: "https://elofit.app/erros/vinculo/codigo-invalido",
    });
  });

  it("erro inesperado vira 500 genérico, sem stack nem mensagem interna", async () => {
    const app = express();
    app.get("/quebra", () => {
      throw new Error("SELECT * FROM senhas: segredo interno");
    });
    app.use(criarManipuladorDeErros(criarLogger({ nivel: "silent" })));
    const res = await request(app).get("/quebra");
    expect(res.status).toBe(500);
    expect(res.body.code).toBe("INTERNO.ERRO");
    expect(JSON.stringify(res.body)).not.toContain("segredo interno");
    expect(JSON.stringify(res.body)).not.toContain("SELECT");
  });
});

describe("validar (Zod estrito)", () => {
  const esquema = z.object({ email: z.email() }).strict();

  function appValidacao() {
    const app = express();
    app.use(express.json());
    app.post("/teste", validar({ body: esquema }), (_req, res) => {
      res.status(204).end();
    });
    app.use(criarManipuladorDeErros(criarLogger({ nivel: "silent" })));
    return app;
  }

  it("aceita corpo válido", async () => {
    const res = await request(appValidacao()).post("/teste").send({ email: "ana@exemplo.com" });
    expect(res.status).toBe(204);
  });

  it("rejeita campo extra (mass assignment) e informa só o NOME do campo", async () => {
    const res = await request(appValidacao())
      .post("/teste")
      .send({ email: "ana@exemplo.com", papel: "PERSONAL" });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("VALIDACAO.INVALIDA");
    expect(JSON.stringify(res.body)).not.toContain("ana@exemplo.com");
  });

  it("não ecoa o valor do campo inválido na resposta", async () => {
    const res = await request(appValidacao()).post("/teste").send({ email: "nao-e-email-secreto" });
    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).not.toContain("nao-e-email-secreto");
  });
});
