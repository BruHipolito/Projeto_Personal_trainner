import type { ButtonHTMLAttributes } from "react";

export type ChipProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> & {
  marcado: boolean;
  onAlternar: (marcado: boolean) => void;
};

export function Chip({ marcado, onAlternar, children, ...resto }: ChipProps) {
  return (
    <button
      type="button"
      {...resto}
      className={`chip${marcado ? " chip--marcado" : ""}`}
      aria-pressed={marcado}
      onClick={() => onAlternar(!marcado)}
    >
      {children}
    </button>
  );
}
