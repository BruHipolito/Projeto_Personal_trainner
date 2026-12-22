import { NomeInvalido } from "./erros.js";

/** RN-02.4: entre 2 e 100 caracteres. */
export class Nome {
  private constructor(readonly valor: string) {}

  static criar(bruto: string): Nome {
    const limpo = bruto.trim();
    if (limpo.length < 2 || limpo.length > 100) throw new NomeInvalido();
    return new Nome(limpo);
  }
}
