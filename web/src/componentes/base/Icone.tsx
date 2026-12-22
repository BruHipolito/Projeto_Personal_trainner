import type { CSSProperties } from "react";

/** Ícone de interface (SVG com currentColor). A cor vem do texto pai, nunca de um hex. */
export function Icone({ src, rotulo }: { src: string; rotulo?: string }) {
  const estilo = { "--icone": `url("${src}")` } as CSSProperties;
  return rotulo ? (
    <span className="icone" role="img" aria-label={rotulo} style={estilo} />
  ) : (
    <span className="icone" aria-hidden="true" style={estilo} />
  );
}
