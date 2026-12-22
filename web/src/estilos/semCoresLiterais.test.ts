import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Regra de ouro (roadmap §1.1): cor só vem de tokens.
 * Falha se houver cor literal (#hex, rgb(), hsl()) fora de specs/design/tokens.
 */
const RAIZ_SRC = join(__dirname, "..");
const PADRAO_COR = /#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(|\b(black|white)\b(?!\s*[)"'`}\]])/g;

function arquivosDeEstilo(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return arquivosDeEstilo(caminho);
    if (nome.endsWith(".test.ts") || nome.endsWith(".test.tsx")) return [];
    return /\.(css|tsx?)$/.test(nome) ? [caminho] : [];
  });
}

describe("tokens de design", () => {
  it("não há cor literal fora de tokens.css", () => {
    const achados: string[] = [];
    for (const arquivo of arquivosDeEstilo(RAIZ_SRC)) {
      const linhas = readFileSync(arquivo, "utf8").split("\n");
      linhas.forEach((linha, i) => {
        if (linha.trimStart().startsWith("//") || linha.trimStart().startsWith("/*")) return;
        const achado = linha.match(PADRAO_COR);
        if (achado) achados.push(`${relative(RAIZ_SRC, arquivo)}:${i + 1} → ${achado[0]}`);
      });
    }
    expect(achados).toEqual([]);
  });
});
