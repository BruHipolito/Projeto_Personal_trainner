import { describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import { criarJoseTokenAcesso, EMISSOR, PUBLICO } from "../../../src/contextos/identidade/infraestrutura/JoseTokenAcesso.js";
import { SEGREDO_TESTE } from "../../apoio/identidadeMemoria.js";

const CLAIMS = { usuarioUuid: "11111111-1111-4111-8111-111111111111", sessaoUuid: "22222222-2222-4222-8222-222222222222", papel: "ALUNO" as const };
const chave = new TextEncoder().encode(SEGREDO_TESTE);

describe("JoseTokenAcesso (architecture §5.2)", () => {
  const acesso = criarJoseTokenAcesso([{ kid: "k1", segredo: SEGREDO_TESTE }], "k1");

  it("emite e valida um token com as claims esperadas, sem dados pessoais", async () => {
    const { token } = await acesso.emitir(CLAIMS);
    expect(await acesso.verificar(token)).toEqual(CLAIMS);
  });

  it("rejeita token com alg none", async () => {
    const semAssinatura = `${Buffer.from(JSON.stringify({ alg: "none", kid: "k1" })).toString("base64url")}.${Buffer.from(JSON.stringify({ sub: CLAIMS.usuarioUuid, sid: CLAIMS.sessaoUuid, papel: "ALUNO", iss: EMISSOR, aud: PUBLICO, exp: 9999999999 })).toString("base64url")}.`;
    expect(await acesso.verificar(semAssinatura)).toBeNull();
  });

  it("rejeita assinatura com outra chave", async () => {
    const falso = await new SignJWT({ sid: CLAIMS.sessaoUuid, papel: "ALUNO" })
      .setProtectedHeader({ alg: "HS256", kid: "k1" })
      .setIssuer(EMISSOR).setAudience(PUBLICO).setSubject(CLAIMS.usuarioUuid)
      .setExpirationTime("10m")
      .sign(new TextEncoder().encode("outra-chave-com-mais-de-32-caracteres-xx"));
    expect(await acesso.verificar(falso)).toBeNull();
  });

  it("rejeita público ou emissor diferentes", async () => {
    const outroPublico = await new SignJWT({ sid: CLAIMS.sessaoUuid, papel: "ALUNO" })
      .setProtectedHeader({ alg: "HS256", kid: "k1" })
      .setIssuer(EMISSOR).setAudience("outro-front").setSubject(CLAIMS.usuarioUuid)
      .setExpirationTime("10m").sign(chave);
    expect(await acesso.verificar(outroPublico)).toBeNull();
  });

  it("rejeita token expirado", async () => {
    const expirado = await new SignJWT({ sid: CLAIMS.sessaoUuid, papel: "ALUNO" })
      .setProtectedHeader({ alg: "HS256", kid: "k1" })
      .setIssuer(EMISSOR).setAudience(PUBLICO).setSubject(CLAIMS.usuarioUuid)
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60).sign(chave);
    expect(await acesso.verificar(expirado)).toBeNull();
  });

  it("aceita chave antiga durante a rotação, pelo kid", async () => {
    const nova = criarJoseTokenAcesso([{ kid: "k2", segredo: "outra-chave-nova-com-mais-de-32-caracteres" }, { kid: "k1", segredo: SEGREDO_TESTE }], "k2");
    const { token } = await criarJoseTokenAcesso([{ kid: "k1", segredo: SEGREDO_TESTE }], "k1").emitir(CLAIMS);
    expect(await nova.verificar(token)).toEqual(CLAIMS);
  });
});
