/**
 * Cliente HTTP único (architecture §12). Anexa o Authorization, e em 401 tenta
 * renovar a sessão uma única vez: requisições concorrentes aguardam a mesma renovação.
 */

export type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  code: string;
  detail?: string;
  instance?: string;
  requestId?: string;
};

export class ErroHttp extends Error {
  readonly status: number;
  readonly codigo: string;

  constructor(status: number, codigo: string, mensagem: string) {
    super(mensagem);
    this.name = "ErroHttp";
    this.status = status;
    this.codigo = codigo;
  }
}

export type OpcoesClienteHttp = {
  baseUrl: string;
  obterToken: () => string | null;
  /** Devolve o novo access token, ou null se a sessão acabou. */
  renovarToken: () => Promise<string | null>;
  fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
};

export type Requisicao = Omit<RequestInit, "body"> & {
  corpo?: unknown;
  semAutenticacao?: boolean;
};

export function criarClienteHttp(opcoes: OpcoesClienteHttp) {
  const fetchFn = opcoes.fetchImpl ?? fetch;
  let renovacaoEmCurso: Promise<string | null> | null = null;

  function renovar(): Promise<string | null> {
    renovacaoEmCurso ??= opcoes.renovarToken().finally(() => {
      renovacaoEmCurso = null;
    });
    return renovacaoEmCurso;
  }

  async function executar<T>(caminho: string, req: Requisicao, jaRenovou: boolean): Promise<T> {
    const headers = new Headers(req.headers);
    headers.set("Accept", "application/json");

    const token = req.semAutenticacao ? null : opcoes.obterToken();
    if (token) headers.set("Authorization", `Bearer ${token}`);

    const { corpo, semAutenticacao, ...restante } = req;
    void semAutenticacao; // usado só para não vazar para o fetch
    let body: BodyInit | undefined;
    if (corpo !== undefined) {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(corpo);
    }

    const resposta = await fetchFn(`${opcoes.baseUrl}${caminho}`, {
      ...restante,
      headers,
      body: body ?? null,
      credentials: "include",
    });

    if (resposta.status === 401 && !jaRenovou && !req.semAutenticacao) {
      const novoToken = await renovar();
      if (novoToken) return executar<T>(caminho, req, true);
    }

    if (!resposta.ok) {
      const problema = (await resposta.json().catch(() => null)) as Partial<ProblemDetails> | null;
      throw new ErroHttp(resposta.status, problema?.code ?? "INTERNO.ERRO", problema?.title ?? "Erro");
    }

    if (resposta.status === 204) return undefined as T;
    return (await resposta.json()) as T;
  }

  return {
    get: <T>(caminho: string, req: Requisicao = {}) => executar<T>(caminho, { ...req, method: "GET" }, false),
    post: <T>(caminho: string, corpo?: unknown, req: Requisicao = {}) =>
      executar<T>(caminho, { ...req, method: "POST", corpo }, false),
    put: <T>(caminho: string, corpo?: unknown, req: Requisicao = {}) =>
      executar<T>(caminho, { ...req, method: "PUT", corpo }, false),
    patch: <T>(caminho: string, corpo?: unknown, req: Requisicao = {}) =>
      executar<T>(caminho, { ...req, method: "PATCH", corpo }, false),
    delete: <T>(caminho: string, req: Requisicao = {}) =>
      executar<T>(caminho, { ...req, method: "DELETE" }, false),
  };
}
