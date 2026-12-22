import { EmailInvalido } from "./erros.js";

const PADRAO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Objeto de valor. RN-02.1: gravado em minúsculas, sem espaços. */
export class Email {
  private constructor(readonly valor: string) {}

  static criar(bruto: string): Email {
    const normalizado = bruto.trim().toLowerCase();
    if (normalizado.length > 254 || !PADRAO.test(normalizado)) {
      throw new EmailInvalido();
    }
    return new Email(normalizado);
  }
}
