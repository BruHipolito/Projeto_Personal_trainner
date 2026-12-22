export type DiaSemanaProps = {
  rotulo: string;
  marcado: boolean;
  onAlternar: (marcado: boolean) => void;
};

/** Bloco de dia da semana (desktop). */
export function DiaSemana({ rotulo, marcado, onAlternar }: DiaSemanaProps) {
  return (
    <button
      type="button"
      className={`dia-semana${marcado ? " dia-semana--marcado" : ""}`}
      aria-pressed={marcado}
      onClick={() => onAlternar(!marcado)}
    >
      {rotulo}
    </button>
  );
}
