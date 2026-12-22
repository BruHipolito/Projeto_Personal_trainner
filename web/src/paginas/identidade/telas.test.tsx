import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { BoasVindas } from "./BoasVindas";
import { CadastroAluno } from "./CadastroAluno";
import { pendenciasSenha, validarCadastro } from "./regrasCadastro";
import { ProvedorToast } from "../../componentes/base/Toast";
import { ErroHttp } from "../../compartilhado/http/clienteHttp";
import { ProvedorAutenticacao } from "../../autenticacao/ContextoAutenticacao";

const cadastrarAlunoMock = vi.fn();
vi.mock("../../api/identidade", () => ({
  cadastrarConta: (_perfil: unknown, entrada: unknown) => cadastrarAlunoMock(entrada),
}));

function telaCadastro() {
  return render(
    <ProvedorToast>
    <ProvedorAutenticacao>
      <MemoryRouter initialEntries={["/aluno/cadastro"]}>
        <Routes>
          <Route path="/aluno/cadastro" element={<CadastroAluno />} />
          <Route path="/" element={<p>início</p>} />
        </Routes>
      </MemoryRouter>
    </ProvedorAutenticacao>
    </ProvedorToast>,
  );
}

beforeEach(() => {
  cadastrarAlunoMock.mockReset();
});

describe("Tela 01 · Boas-vindas", () => {
  it("mostra a mensagem de boas-vindas e os dois perfis", () => {
    render(
      <MemoryRouter>
        <BoasVindas />
      </MemoryRouter>,
    );
    expect(screen.getByRole("heading", { name: "Seu personal e seu treino, conectados." })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sou aluno" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sou personal trainer" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entrar" })).toBeInTheDocument();
  });
});

describe("Regras do cadastro de aluno (RN-02.2, RN-02.4, RN-02.7)", () => {
  it("lista os requisitos de senha que faltam", () => {
    expect(pendenciasSenha("abc")).toEqual(["mínimo 8 caracteres", "um número"]);
    expect(pendenciasSenha("senha1234")).toEqual([]);
  });

  it("exige nome, e-mail, senha e aceite dos termos", () => {
    expect(validarCadastro({ nome: "A", email: "x", senha: "curta", aceitou: false })).toEqual({
      nome: expect.any(String),
      email: expect.any(String),
      senha: expect.any(String),
      termos: expect.any(String),
    });
  });

  it("aceita um cadastro válido sem erros", () => {
    expect(validarCadastro({ nome: "Ana Souza", email: "ana@exemplo.com", senha: "senha1234", aceitou: true })).toEqual({});
  });
});

describe("Tela 02 · Criar conta de aluno", () => {
  it("não mostra campo de código de vínculo (é da Fase 2)", () => {
    telaCadastro();
    expect(screen.queryByText(/código/i)).not.toBeInTheDocument();
  });

  it("não envia nada enquanto houver erro de validação", async () => {
    telaCadastro();
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    expect(cadastrarAlunoMock).not.toHaveBeenCalled();
    expect(screen.getByText(/Aceite os Termos/)).toBeInTheDocument();
  });

  it("envia o cadastro e mostra a confirmação de e-mail", async () => {
    cadastrarAlunoMock.mockResolvedValue({ uuid: "u", emailEnviado: true });
    telaCadastro();
    await userEvent.type(screen.getByLabelText("Nome completo"), "Ana Souza");
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha1234");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));

    expect(cadastrarAlunoMock).toHaveBeenCalledWith({
      nome: "Ana Souza",
      email: "ana@exemplo.com",
      senha: "senha1234",
      aceitouTermos: true,
    });
    expect(await screen.findByRole("heading", { name: "Confirme seu e-mail" })).toBeInTheDocument();
    expect(screen.getByText(/ana@exemplo.com/)).toBeInTheDocument();
  });

  it("e-mail já cadastrado aparece no campo de e-mail (E-02.1)", async () => {
    cadastrarAlunoMock.mockRejectedValue(new ErroHttp(409, "IDENTIDADE.EMAIL_JA_CADASTRADO", "x"));
    telaCadastro();
    await userEvent.type(screen.getByLabelText("Nome completo"), "Ana Souza");
    await userEvent.type(screen.getByLabelText("E-mail"), "ana@exemplo.com");
    await userEvent.type(screen.getByLabelText("Senha"), "senha1234");
    await userEvent.click(screen.getByRole("checkbox"));
    await userEvent.click(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() => expect(screen.getByText("Já existe uma conta com este e-mail. Deseja entrar?")).toBeInTheDocument());
  });
});
