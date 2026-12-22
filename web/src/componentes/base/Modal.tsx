import { useEffect, useId, type ReactNode } from "react";

export type ModalProps = {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children?: ReactNode;
  /** Ações (botões). Ações destrutivas sempre passam por aqui (roadmap §1.5). */
  acoes?: ReactNode;
};

/** Modal de confirmação: foco inicial no diálogo, Esc fecha, clique no fundo fecha. */
export function Modal({ aberto, titulo, onFechar, children, acoes }: ModalProps) {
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
    <div className="sobreposicao" onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div className="painel" role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
        <h2 id={idTitulo} className="painel__titulo">{titulo}</h2>
        {children}
        {acoes && <div className="painel__acoes">{acoes}</div>}
      </div>
    </div>
  );
}
