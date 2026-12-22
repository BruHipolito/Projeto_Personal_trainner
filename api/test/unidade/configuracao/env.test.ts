import { describe, expect, it } from "vitest";
import { carregarConfiguracao, ErroConfiguracao } from "../../../src/configuracao/env.js";

const VALIDO: NodeJS.ProcessEnv = {
  NODE_ENV: "test",
  PORT: "3000",
  DATABASE_URL: "mysql://u:p@localhost:3306/elofit",
  ORIGEM_FRONT: "http://localhost:5173",
  JWT_CHAVES: JSON.stringify([{ kid: "k1", segredo: "x".repeat(32) }]),
  JWT_CHAVE_ATIVA: "k1",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "segredo-google",
  RESEND_API_KEY: "re_chave",
  CLOUDINARY_CLOUD_NAME: "nuvem",
  CLOUDINARY_API_KEY: "chave",
  CLOUDINARY_API_SECRET: "segredo-cloud",
  TOKEN_SERVICO_INTERNO: "t".repeat(32),
};

describe("carregarConfiguracao", () => {
  it("aceita um conjunto completo e válido", () => {
    const config = carregarConfiguracao(VALIDO);
    expect(config.PORT).toBe(3000);
    expect(config.JWT_CHAVES[0]?.kid).toBe("k1");
  });

  it("informa o NOME da variável faltante, sem expor valores", () => {
    const sem: NodeJS.ProcessEnv = { ...VALIDO, DATABASE_URL: undefined };
    try {
      carregarConfiguracao(sem);
      expect.unreachable();
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroConfiguracao);
      expect((erro as ErroConfiguracao).variaveis).toContain("DATABASE_URL");
      expect((erro as Error).message).not.toContain("mysql://");
    }
  });

  it("rejeita segredo JWT com menos de 256 bits (32 caracteres)", () => {
    const env = { ...VALIDO, JWT_CHAVES: JSON.stringify([{ kid: "k1", segredo: "curto" }]) };
    expect(() => carregarConfiguracao(env)).toThrow(ErroConfiguracao);
  });

  it("rejeita JWT_CHAVES que não é JSON, sem vazar o conteúdo", () => {
    const env = { ...VALIDO, JWT_CHAVES: "{nao-json" };
    try {
      carregarConfiguracao(env);
      expect.unreachable();
    } catch (erro) {
      expect((erro as ErroConfiguracao).variaveis).toEqual(["JWT_CHAVES"]);
      expect((erro as Error).message).not.toContain("nao-json");
    }
  });

  it("exige que JWT_CHAVE_ATIVA exista em JWT_CHAVES", () => {
    const env = { ...VALIDO, JWT_CHAVE_ATIVA: "inexistente" };
    expect(() => carregarConfiguracao(env)).toThrow("JWT_CHAVE_ATIVA");
  });

  it("rejeita DATABASE_URL que não é MySQL", () => {
    const env = { ...VALIDO, DATABASE_URL: "postgres://x" };
    expect(() => carregarConfiguracao(env)).toThrow("DATABASE_URL");
  });
});
