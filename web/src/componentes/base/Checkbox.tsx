import type { InputHTMLAttributes } from "react";

export type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  rotulo: string;
};

export function Checkbox({ rotulo, ...resto }: CheckboxProps) {
  return (
    <label className="checkbox">
      <input {...resto} type="checkbox" className="checkbox__input" />
      <span className="checkbox__marca" aria-hidden="true">✓</span>
      <span>{rotulo}</span>
    </label>
  );
}
