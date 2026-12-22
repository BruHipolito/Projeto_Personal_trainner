import bcrypt from "bcryptjs";
import type { HasherSenha } from "../aplicacao/portas/servicos.js";

/** Hash bcrypt (RN-02.3). O custo vem da política (12 em produção, RN-02.3). */
export function criarBcryptHasher(custo: number): HasherSenha {
  return {
    gerar: (senha) => bcrypt.hash(senha, custo),
    comparar: (senha, hash) => bcrypt.compare(senha, hash),
  };
}
