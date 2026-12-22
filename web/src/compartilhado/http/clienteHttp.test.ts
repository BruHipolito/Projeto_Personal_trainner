import { describe, expect, it, vi } from "vitest";
import { criarClienteHttp, ErroHttp } from "./clienteHttp";
import { mensagemDeErro } from "./mensagensErro";

function respostaJson(status: number, corpo: unknown): Response {
  return new Response(status === 204 ? null : JSON.stringify(corpo), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("clienteHttp", () => {
  it("anexa o Bearer quando há token", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => respostaJson(200, { ok: true }));
    const cliente = criarClienteHttp({ baseUrl: "http://api", obterToken: () => "abc", renovarToken: async () => null, fetchImpl });
    await cliente.get("/x");
    const headers = new Headers((fetchImpl.mock.calls[0]?.[1] as RequestInit).headers);
    expect(headers.get("Authorization")).toBe("Bearer abc");
  });

  it("em 401 renova uma vez e repete a requisição", async () => {
    let token = "velho";
    const fetchImpl = vi
      .fn<(url: string, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(respostaJson(401, { code: "AUTENTICACAO.NAO_AUTENTICADO" }))
      .mockResolvedValueOnce(respostaJson(200, { dados: 1 }));
    const renovarToken = vi.fn(async () => {
      token = "novo";
      return token;
    });
    const cliente = criarClienteHttp({ baseUrl: "http://api", obterToken: () => token, renovarToken, fetchImpl });

    await expect(cliente.get("/x")).resolves.toEqual({ dados: 1 });
    expect(renovarToken).toHaveBeenCalledTimes(1);
  });

  it("requisições concorrentes em 401 compartilham uma única renovação", async () => {
    let autorizado = false;
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const bearer = new Headers(init?.headers).get("Authorization");
      if (bearer === "Bearer novo") return respostaJson(200, { ok: true });
      return respostaJson(401, { code: "AUTENTICACAO.NAO_AUTENTICADO" });
    });
    const renovarToken = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 10));
      autorizado = true;
      return "novo";
    });
    const cliente = criarClienteHttp({
      baseUrl: "http://api",
      obterToken: () => (autorizado ? "novo" : "velho"),
      renovarToken,
      fetchImpl,
    });

    await Promise.all([cliente.get("/a"), cliente.get("/b"), cliente.get("/c")]);
    expect(renovarToken).toHaveBeenCalledTimes(1);
  });

  it("sem sessão renovável, lança ErroHttp com o code do Problem Details", async () => {
    const fetchImpl = vi.fn(async (_url: string, _init?: RequestInit) => respostaJson(401, { code: "AUTENTICACAO.NAO_AUTENTICADO", title: "Não autenticado" }));
    const cliente = criarClienteHttp({ baseUrl: "http://api", obterToken: () => null, renovarToken: async () => null, fetchImpl });

    const erro = await cliente.get("/x").catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroHttp);
    expect((erro as ErroHttp).codigo).toBe("AUTENTICACAO.NAO_AUTENTICADO");
  });
});

describe("mensagemDeErro", () => {
  it("traduz o code conhecido e não expõe detalhes técnicos", () => {
    const erro = new ErroHttp(422, "VALIDACAO.INVALIDA", "Dados inválidos");
    expect(mensagemDeErro(erro)).toBe("Revise os campos destacados.");
  });

  it("trata falha de rede como sem conexão", () => {
    expect(mensagemDeErro(new TypeError("Failed to fetch"))).toMatch(/Sem conexão/);
  });
});
