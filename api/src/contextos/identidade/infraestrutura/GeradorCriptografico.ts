import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { GeradorIdentificadores } from "../aplicacao/portas/servicos.js";

/** Tokens opacos de 256 bits e UUID v4. Só o hash SHA-256 é persistido (RN-02A.2). */
export const geradorCriptografico: GeradorIdentificadores = {
  uuid: () => randomUUID(),
  tokenOpaco: () => {
    const valor = randomBytes(32).toString("base64url");
    return { valor, hash: createHash("sha256").update(valor).digest("hex") };
  },
  hashDe: (valor) => createHash("sha256").update(valor).digest("hex"),
};
