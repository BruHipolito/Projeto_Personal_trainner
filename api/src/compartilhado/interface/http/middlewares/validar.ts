import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { ErroValidacao } from "../../../dominio/erros/erros.js";

/**
 * Valida corpo, parâmetros e query com um schema Zod estrito (architecture §5.7, mass assignment).
 * Erros informam somente os NOMES dos campos, nunca os valores.
 */

type Alvos = {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
};

export function validar(alvos: Alvos): RequestHandler {
  return (req, _res, next) => {
    const problemas = new Set<string>();

    for (const alvo of ["body", "params", "query"] as const) {
      const esquema = alvos[alvo];
      if (!esquema) continue;

      const resultado = esquema.safeParse(req[alvo]);
      if (!resultado.success) {
        for (const issue of resultado.error.issues) {
          problemas.add(issue.path.length > 0 ? `${alvo}.${issue.path.join(".")}` : alvo);
        }
        continue;
      }

      if (alvo === "body") req.body = resultado.data;
    }

    if (problemas.size > 0) {
      next(new ErroValidacao([...problemas]));
      return;
    }
    next();
  };
}
