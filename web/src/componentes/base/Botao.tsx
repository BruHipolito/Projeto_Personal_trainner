import type { ButtonHTMLAttributes } from "react";

export type TipoBotao = "primario" | "secundario" | "contorno-claro" | "alerta" | "escuro";

export type BotaoProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  tipo?: TipoBotao;
  /** Mostra spinner no lugar do rótulo, mantendo a largura do botão. */
  carregando?: boolean;
};

export function Botao({ tipo = "primario", carregando = false, disabled, className, children, ...resto }: BotaoProps) {
  const classes = [
    "botao",
    `botao--${tipo}`,
    carregando ? "botao--carregando" : "",
    className ?? "",
  ].filter(Boolean).join(" ");

  return (
    <button
      type="button"
      {...resto}
      className={classes}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
    >
      {children}
      {carregando && <span className="botao__giro" role="status" aria-label="Carregando" />}
    </button>
  );
}
