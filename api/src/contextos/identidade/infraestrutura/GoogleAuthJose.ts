import { createRemoteJWKSet, jwtVerify } from "jose";
import type { GoogleAuthPort } from "../aplicacao/portas/servicos.js";

const JWKS_GOOGLE = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const EMISSORES = ["https://accounts.google.com", "accounts.google.com"];

/**
 * Verifica o ID token do Google localmente: assinatura pelas chaves públicas do Google,
 * emissor, público (client id) e expiração. Não precisa do client secret.
 */
export function criarGoogleAuthJose(clientId: string): GoogleAuthPort {
  return {
    async verificarIdToken(idToken) {
      try {
        const { payload } = await jwtVerify(idToken, JWKS_GOOGLE, {
          issuer: EMISSORES,
          audience: clientId,
          algorithms: ["RS256"],
        });
        if (typeof payload.sub !== "string" || typeof payload["email"] !== "string") return null;
        return {
          sub: payload.sub,
          email: payload["email"],
          emailVerificado: payload["email_verified"] === true,
          nome: typeof payload["name"] === "string" ? payload["name"] : "",
        };
      } catch {
        return null;
      }
    },
  };
}
