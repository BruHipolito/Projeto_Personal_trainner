import { SignJWT, jwtVerify, decodeProtectedHeader } from "jose";
import { randomUUID } from "node:crypto";
import type { ClaimsAcesso, TokenAcessoPort } from "../aplicacao/portas/servicos.js";
import { MINUTOS_ACCESS_TOKEN } from "../../../configuracao/constantes.js";
import type { Papel } from "../dominio/Usuario.js";

export const EMISSOR = "elofit-api";
export const PUBLICO = "elofit-web";

export type ChaveJwt = { kid: string; segredo: string };

/**
 * Access token JWT HS256 (architecture §5.1 e §5.2). Chaves por `kid` para rotação.
 * Aceita só HS256: qualquer outro `alg`, inclusive `none`, é rejeitado pelo jose.
 */
export function criarJoseTokenAcesso(chaves: ChaveJwt[], kidAtivo: string): TokenAcessoPort {
  const porKid = new Map(chaves.map((c) => [c.kid, new TextEncoder().encode(c.segredo)]));
  const chaveAtiva = porKid.get(kidAtivo);
  if (!chaveAtiva) throw new Error("kid ativo ausente nas chaves JWT");

  return {
    async emitir(claims: ClaimsAcesso) {
      const expiraEm = new Date(Date.now() + MINUTOS_ACCESS_TOKEN * 60_000);
      const token = await new SignJWT({ sid: claims.sessaoUuid, papel: claims.papel })
        .setProtectedHeader({ alg: "HS256", kid: kidAtivo })
        .setIssuer(EMISSOR)
        .setAudience(PUBLICO)
        .setSubject(claims.usuarioUuid)
        .setJti(randomUUID())
        .setIssuedAt()
        .setExpirationTime(expiraEm)
        .sign(chaveAtiva);
      return { token, expiraEm };
    },

    async verificar(token: string) {
      try {
        const cabecalho = decodeProtectedHeader(token);
        const chave = cabecalho.kid ? porKid.get(cabecalho.kid) : undefined;
        if (!chave) return null;
        const { payload } = await jwtVerify(token, chave, {
          algorithms: ["HS256"],
          issuer: EMISSOR,
          audience: PUBLICO,
        });
        const papel = payload["papel"];
        const sid = payload["sid"];
        if (typeof payload.sub !== "string" || typeof sid !== "string") return null;
        if (papel !== "PERSONAL" && papel !== "ALUNO") return null;
        return { usuarioUuid: payload.sub, sessaoUuid: sid, papel: papel as Papel };
      } catch {
        // Qualquer token malformado, expirado ou com assinatura inválida é apenas "não autenticado".
        return null;
      }
    },
  };
}
