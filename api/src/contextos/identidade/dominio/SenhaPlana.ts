import { SenhaFraca } from "./erros.js";

/**
 * Política RN-02.2: mínimo 8 caracteres, letras e números.
 * Limite de 72 bytes: o bcrypt ignora o que passar disso.
 */
export class SenhaPlana {
  private constructor(readonly valor: string) {}

  static pendencias(valor: string): string[] {
    const pendencias: string[] = [];
    if (valor.length < 8) pendencias.push("Mínimo de 8 caracteres");
    if (Buffer.byteLength(valor, "utf8") > 72) pendencias.push("Máximo de 72 caracteres");
    if (!/[A-Za-z]/.test(valor)) pendencias.push("Pelo menos uma letra");
    if (!/[0-9]/.test(valor)) pendencias.push("Pelo menos um número");
    return pendencias;
  }

  static criar(valor: string): SenhaPlana {
    const pendencias = SenhaPlana.pendencias(valor);
    if (pendencias.length > 0) throw new SenhaFraca(pendencias);
    return new SenhaPlana(valor);
  }
}
