import { useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from "react";

type Base = {
  rotulo: string;
  ajuda?: string | undefined;
  erro?: string | undefined;
  id?: string;
};

export type CampoProps =
  | (Base & { multilinha?: false } & InputHTMLAttributes<HTMLInputElement>)
  | (Base & { multilinha: true } & TextareaHTMLAttributes<HTMLTextAreaElement>);

/** Campo com rótulo, ajuda e erro ligados por aria. */
export function Campo(props: CampoProps) {
  const { rotulo, ajuda, erro, id, multilinha, ...resto } = props;
  const gerado = useId();
  const idCampo = id ?? gerado;
  const idAjuda = `${idCampo}-ajuda`;
  const idErro = `${idCampo}-erro`;
  const descritores = [erro ? idErro : null, ajuda && !erro ? idAjuda : null].filter(Boolean).join(" ") || undefined;

  const comum = {
    id: idCampo,
    className: "campo__caixa",
    "aria-invalid": erro ? true : undefined,
    "aria-describedby": descritores,
  };

  return (
    <div className={`campo${erro ? " campo--erro" : ""}`}>
      <label className="campo__rotulo" htmlFor={idCampo}>{rotulo}</label>
      {multilinha ? (
        <textarea {...(resto as TextareaHTMLAttributes<HTMLTextAreaElement>)} {...comum} />
      ) : (
        <input {...(resto as InputHTMLAttributes<HTMLInputElement>)} {...comum} />
      )}
      {erro && <span id={idErro} className="campo__erro" role="alert">{erro}</span>}
      {ajuda && !erro && <span id={idAjuda} className="campo__ajuda">{ajuda}</span>}
    </div>
  );
}
