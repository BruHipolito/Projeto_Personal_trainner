import { useId } from "react";
import { Icone } from "./Icone";
import iconeCodigo from "../../../../specs/design/assets/icons/codigo.svg?url";

/** Formata para XXXX-XXXX: maiúsculas e alfanuméricos, até 8 caracteres. */
export function formatarCodigo(bruto: string): string {
  const limpo = bruto.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
  return limpo.length > 4 ? `${limpo.slice(0, 4)}-${limpo.slice(4)}` : limpo;
}

export type CampoCodigoProps = {
  rotulo: string;
  valor: string;
  onMudar: (valor: string) => void;
  erro?: string;
};

/** Campo de código de vínculo: fundo marinho, ícone lime, máscara XXXX-XXXX. */
export function CampoCodigo({ rotulo, valor, onMudar, erro }: CampoCodigoProps) {
  const id = useId();
  return (
    <div className={`campo${erro ? " campo--erro" : ""}`}>
      <label className="campo__rotulo" htmlFor={id}>{rotulo}</label>
      <div className="campo-codigo">
        <Icone src={iconeCodigo} />
        <input
          id={id}
          className="campo-codigo__caixa"
          inputMode="text"
          autoComplete="off"
          placeholder="XXXX-XXXX"
          maxLength={9}
          value={valor}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => onMudar(formatarCodigo(e.target.value))}
        />
      </div>
      {erro && <span className="campo__erro" role="alert">{erro}</span>}
    </div>
  );
}
