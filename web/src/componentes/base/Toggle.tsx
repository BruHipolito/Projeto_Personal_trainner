export type ToggleProps = {
  rotulo: string;
  ligado: boolean;
  onAlternar: (ligado: boolean) => void;
  disabled?: boolean;
};

export function Toggle({ rotulo, ligado, onAlternar, disabled = false }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={rotulo}
      aria-checked={ligado}
      className="toggle"
      disabled={disabled}
      onClick={() => onAlternar(!ligado)}
    />
  );
}
