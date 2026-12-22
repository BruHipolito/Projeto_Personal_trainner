export type OpcaoSegmento<T extends string> = { valor: T; rotulo: string };

export type SegmentoProps<T extends string> = {
  rotulo: string;
  opcoes: readonly OpcaoSegmento<T>[];
  valor: T;
  onMudar: (valor: T) => void;
};

export function Segmento<T extends string>({ rotulo, opcoes, valor, onMudar }: SegmentoProps<T>) {
  return (
    <div className="segmento" role="group" aria-label={rotulo}>
      {opcoes.map((opcao) => {
        const marcado = opcao.valor === valor;
        return (
          <button
            key={opcao.valor}
            type="button"
            className={`segmento__item${marcado ? " segmento__item--marcado" : ""}`}
            aria-pressed={marcado}
            onClick={() => onMudar(opcao.valor)}
          >
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}
