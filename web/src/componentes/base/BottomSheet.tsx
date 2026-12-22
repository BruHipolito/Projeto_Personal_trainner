import { useEffect, useId, type ReactNode } from "react";

export type BottomSheetProps = {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children?: ReactNode;
};

/** Folha que sobe da borda inferior (uso no mobile do aluno). */
export function BottomSheet({ aberto, titulo, onFechar, children }: BottomSheetProps) {
  const idTitulo = useId();

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", aoTeclar);
    return () => document.removeEventListener("keydown", aoTeclar);
  }, [aberto, onFechar]);

  if (!aberto) return null;

  return (
    <div className="sobreposicao sobreposicao--folha" onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className="painel" role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
        <h2 id={idTitulo} className="painel__titulo">{titulo}</h2>
        {children}
      </div>
    </div>
  );
}
