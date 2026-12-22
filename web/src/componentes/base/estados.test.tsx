import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { BottomSheet } from "./BottomSheet";
import { PilulaStatus, type StatusPilula } from "./PilulaStatus";

const CSS = readFileSync(resolve("src/estilos/componentes.css"), "utf8");

/** Estados de interação de §1.4 e HANDOFF §3: hover, foco, pressionado, desabilitado. */
describe("Estados de interação nos estilos base", () => {
  it.each([
    [".botao:hover"],
    [".botao:active"],
    [".botao:disabled"],
    [".chip:hover"],
    [".chip:active"],
    [".segmento__item:hover"],
    [".segmento__item:active"],
    [".toggle:hover"],
    [".toggle:active"],
    [".toggle:disabled"],
    [".campo__caixa:disabled"],
  ])("define %s", (seletor) => {
    expect(CSS).toContain(seletor);
  });

  it("define foco visível global", () => {
    expect(CSS).toMatch(/:focus-visible\s*\{/);
  });
});

describe("BottomSheet", () => {
  it("não renderiza quando fechada", () => {
    render(<BottomSheet aberto={false} titulo="Relatar dor" onFechar={() => {}}>Conteúdo</BottomSheet>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("abre como diálogo modal com título", () => {
    render(<BottomSheet aberto titulo="Relatar dor" onFechar={() => {}}>Conteúdo</BottomSheet>);
    expect(screen.getByRole("dialog", { name: "Relatar dor" })).toHaveAttribute("aria-modal", "true");
  });

  it("fecha com Esc", () => {
    const aoFechar = vi.fn();
    render(<BottomSheet aberto titulo="Relatar dor" onFechar={aoFechar}>Conteúdo</BottomSheet>);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });

  it("fecha ao clicar no overlay, mas não no painel", () => {
    const aoFechar = vi.fn();
    const { container } = render(<BottomSheet aberto titulo="Relatar dor" onFechar={aoFechar}>Conteúdo</BottomSheet>);
    fireEvent.mouseDown(screen.getByRole("dialog"));
    expect(aoFechar).not.toHaveBeenCalled();
    fireEvent.mouseDown(container.querySelector(".sobreposicao") as Element);
    expect(aoFechar).toHaveBeenCalledTimes(1);
  });
});

describe("PilulaStatus", () => {
  const rotulos: Record<StatusPilula, string> = {
    respondido: "Respondido",
    publicado: "Publicado",
    pendente: "Pendente",
    rascunho: "Rascunho",
    "alterado-hoje": "Alterado hoje",
  };

  it.each(Object.entries(rotulos))("mostra o rótulo do status %s", (status, rotulo) => {
    render(<PilulaStatus status={status as StatusPilula} />);
    expect(screen.getByText(rotulo)).toHaveClass(`pilula--${status}`);
  });
});
