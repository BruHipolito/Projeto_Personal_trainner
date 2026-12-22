import { describe, expect, it } from "vitest";
import { Email } from "../../../src/contextos/identidade/dominio/Email.js";
import { SenhaPlana } from "../../../src/contextos/identidade/dominio/SenhaPlana.js";
import { Nome } from "../../../src/contextos/identidade/dominio/Nome.js";
import { Usuario } from "../../../src/contextos/identidade/dominio/Usuario.js";
import { Sessao } from "../../../src/contextos/identidade/dominio/Sessao.js";
import { TokenAcao } from "../../../src/contextos/identidade/dominio/TokenAcao.js";
import { SenhaFraca } from "../../../src/contextos/identidade/dominio/erros.js";

const AGORA = new Date("2026-06-01T12:00:00Z");
const MIN = 60_000;
const DIA = 86_400_000;

describe("Email", () => {
  it("normaliza para minúsculas e sem espaços (RN-02.1)", () => {
    expect(Email.criar("  Ana@Exemplo.COM ").valor).toBe("ana@exemplo.com");
  });
  it("recusa formato inválido", () => {
    expect(() => Email.criar("sem-arroba")).toThrow(expect.objectContaining({ codigo: "IDENTIDADE.EMAIL_INVALIDO" }));
  });
});

describe("Nome", () => {
  it("exige entre 2 e 100 caracteres (RN-02.4)", () => {
    expect(() => Nome.criar("A")).toThrow();
    expect(() => Nome.criar("A".repeat(101))).toThrow();
    expect(Nome.criar("Ana").valor).toBe("Ana");
  });
});

describe("SenhaPlana (RN-02.2)", () => {
  it("lista todos os requisitos não atendidos (E-02.4)", () => {
    expect(SenhaPlana.pendencias("abc")).toEqual(["Mínimo de 8 caracteres", "Pelo menos um número"]);
  });
  it("aceita letra e número com 8 ou mais caracteres", () => {
    expect(SenhaPlana.pendencias("senha123")).toEqual([]);
  });
  it("rejeita senha só com letras", () => {
    expect(() => SenhaPlana.criar("somenteletras")).toThrow(SenhaFraca);
  });
  it("limita a 72 bytes, onde o bcrypt deixa de ler", () => {
    expect(SenhaPlana.pendencias("a1".repeat(40))).toContain("Máximo de 72 caracteres");
  });
});

function usuarioBase(): Usuario {
  return Usuario.novo({
    uuid: "11111111-1111-4111-8111-111111111111",
    papel: "ALUNO",
    nome: Nome.criar("Ana"),
    email: Email.criar("ana@exemplo.com"),
    senhaHash: "hash",
    criadoEm: AGORA,
  });
}

describe("Usuario: bloqueio por tentativas (RN-03.1)", () => {
  it("a décima falha seguida bloqueia por 15 minutos", () => {
    const u = usuarioBase();
    for (let i = 0; i < 9; i++) u.registrarFalhaLogin(AGORA);
    expect(u.bloqueadoEm(AGORA)).toBe(false);
    u.registrarFalhaLogin(AGORA);
    expect(u.bloqueadoEm(AGORA)).toBe(true);
    expect(u.bloqueadoEm(new Date(AGORA.getTime() + 15 * MIN + 1))).toBe(false);
  });

  it("login bem-sucedido zera a contagem", () => {
    const u = usuarioBase();
    for (let i = 0; i < 9; i++) u.registrarFalhaLogin(AGORA);
    u.registrarSucessoLogin();
    u.registrarFalhaLogin(AGORA);
    expect(u.bloqueadoEm(AGORA)).toBe(false);
  });

  it("só pode entrar por senha com e-mail confirmado", () => {
    const u = usuarioBase();
    expect(u.podeEntrarPorSenha()).toBe(false);
    u.confirmarEmail(AGORA);
    expect(u.podeEntrarPorSenha()).toBe(true);
  });
});

describe("Sessao: expiração (RN-03.2, architecture §5.4)", () => {
  const sessao = () =>
    Sessao.nova({ uuid: "s", usuarioUuid: "u", userAgentResumo: null, ipHash: null, agora: AGORA });

  it("expira após 7 dias sem uso", () => {
    const s = sessao();
    expect(s.estaAtivaEm(new Date(AGORA.getTime() + 6 * DIA))).toBe(true);
    expect(s.estaAtivaEm(new Date(AGORA.getTime() + 7 * DIA + 1))).toBe(false);
  });

  it("uso renova a janela de inatividade", () => {
    const s = sessao();
    s.registrarUso(new Date(AGORA.getTime() + 6 * DIA));
    expect(s.estaAtivaEm(new Date(AGORA.getTime() + 12 * DIA))).toBe(true);
  });

  it("vida absoluta de 30 dias mesmo com uso constante", () => {
    const s = sessao();
    for (let d = 1; d <= 29; d++) s.registrarUso(new Date(AGORA.getTime() + d * DIA));
    expect(s.estaAtivaEm(new Date(AGORA.getTime() + 30 * DIA + 1))).toBe(false);
  });

  it("revogada não está ativa, e a primeira revogação prevalece", () => {
    const s = sessao();
    s.revogar("LOGOUT", AGORA);
    s.revogar("TROCA_SENHA", AGORA);
    expect(s.estaAtivaEm(AGORA)).toBe(false);
    expect(s.paraDados().motivoRevogacao).toBe("LOGOUT");
  });
});

describe("TokenAcao: uso único e validade (RN-02A.2, RN-14.1)", () => {
  it("é válido até expirar e deixa de valer depois de usado", () => {
    const t = TokenAcao.novo({ usuarioUuid: "u", tipo: "REDEFINIR_SENHA", tokenHash: "h", validadeMs: 30 * MIN, agora: AGORA });
    expect(t.valido(new Date(AGORA.getTime() + 29 * MIN))).toBe(true);
    expect(t.valido(new Date(AGORA.getTime() + 31 * MIN))).toBe(false);
    t.marcarUsado(AGORA);
    expect(t.valido(AGORA)).toBe(false);
  });
});
