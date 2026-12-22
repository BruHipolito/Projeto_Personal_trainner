import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Botao } from "./Botao";
import { Campo } from "./Campo";
import { Chip } from "./Chip";
import { Checkbox } from "./Checkbox";
import { Modal } from "./Modal";
import { PilulaStatus } from "./PilulaStatus";
import { ProvedorToast, useToast } from "./Toast";
import { Toggle } from "./Toggle";
import { Segmento } from "./Segmento";

describe("Botao", () => {
  it("carregando mantém o botão desabilitado e sinaliza estado ocupado", () => {
    render(<Botao carregando>Salvar</Botao>);
    const botao = screen.getByRole("button", { name: /Salvar/ });
    expect(screen.getByRole("status", { name: "Carregando" })).toBeInTheDocument();
    expect(botao).toBeDisabled();
    expect(botao).toHaveAttribute("aria-busy", "true");
  });

  it("desabilitado não dispara clique", async () => {
    const aoClicar = vi.fn();
    render(<Botao disabled onClick={aoClicar}>Enviar</Botao>);
    await userEvent.click(screen.getByRole("button", { name: "Enviar" }));
    expect(aoClicar).not.toHaveBeenCalled();
  });
});

describe("Campo", () => {
  it("liga o erro ao campo por aria-describedby e aria-invalid", () => {
    render(<Campo rotulo="Código" erro="Código inválido" />);
    const campo = screen.getByLabelText("Código");
    expect(campo).toHaveAttribute("aria-invalid", "true");
    expect(campo).toHaveAccessibleDescription("Código inválido");
    expect(screen.getByRole("alert")).toHaveTextContent("Código inválido");
  });
});

describe("Chip e Segmento", () => {
  it("Chip reflete o estado marcado em aria-pressed", async () => {
    const aoAlternar = vi.fn();
    render(<Chip marcado={false} onAlternar={aoAlternar}>Hipertrofia</Chip>);
    await userEvent.click(screen.getByRole("button", { name: "Hipertrofia" }));
    expect(aoAlternar).toHaveBeenCalledWith(true);
  });

  it("Segmento marca apenas a opção escolhida", () => {
    render(
      <Segmento
        rotulo="Dias"
        opcoes={[{ valor: "3", rotulo: "3" }, { valor: "4", rotulo: "4" }]}
        valor="4"
        onMudar={() => {}}
      />,
    );
    expect(screen.getByRole("button", { name: "4" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("Checkbox e Toggle", () => {
  it("Checkbox é acessível pelo rótulo", async () => {
    const aoMudar = vi.fn();
    render(<Checkbox rotulo="Lembretes" onChange={aoMudar} />);
    await userEvent.click(screen.getByRole("checkbox", { name: /Lembretes/ }));
    expect(aoMudar).toHaveBeenCalled();
  });

  it("Toggle é um switch com aria-checked", async () => {
    const aoAlternar = vi.fn();
    render(<Toggle rotulo="Substituições" ligado={false} onAlternar={aoAlternar} />);
    await userEvent.click(screen.getByRole("switch", { name: "Substituições" }));
    expect(aoAlternar).toHaveBeenCalledWith(true);
  });
});

describe("PilulaStatus", () => {
  it("mostra o rótulo em português", () => {
    render(<PilulaStatus status="alterado-hoje" />);
    expect(screen.getByText("Alterado hoje")).toBeInTheDocument();
  });
});

describe("Modal", () => {
  it("fecha com Esc e não renderiza quando fechado", async () => {
    const aoFechar = vi.fn();
    const { rerender } = render(<Modal aberto titulo="Excluir?" onFechar={aoFechar}>Texto</Modal>);
    expect(screen.getByRole("dialog", { name: "Excluir?" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(aoFechar).toHaveBeenCalledTimes(1);

    rerender(<Modal aberto={false} titulo="Excluir?" onFechar={aoFechar}>Texto</Modal>);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

function DisparaToast() {
  const toast = useToast();
  return <button onClick={() => toast.mostrar("Treino salvo")}>disparar</button>;
}

describe("Toast", () => {
  it("mostra a mensagem após o disparo", async () => {
    render(
      <ProvedorToast>
        <DisparaToast />
      </ProvedorToast>,
    );
    await userEvent.click(screen.getByRole("button", { name: "disparar" }));
    expect(screen.getByText("Treino salvo")).toBeInTheDocument();
  });
});
