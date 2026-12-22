import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { definirToken, restaurarSessao } from "../compartilhado/http/clienteApi";
import { encerrarSessao, obterUsuarioAtual, type RespostaSessao, type UsuarioAtual } from "../api/identidade";

export type EstadoAutenticacao =
  | { status: "carregando" }
  | { status: "anonimo" }
  | { status: "autenticado"; usuario: UsuarioAtual };

type Contexto = {
  estado: EstadoAutenticacao;
  /** Chamado depois de entrar ou cadastrar com sucesso: guarda o token e carrega a conta. */
  iniciarSessao: (resposta: RespostaSessao) => Promise<UsuarioAtual>;
  /** Recarrega a conta (ex.: depois de trocar e-mail ou senha). */
  recarregarUsuario: () => Promise<void>;
  /** Encerra a sessão no servidor e localmente (UC-13). Sempre termina localmente. */
  sair: () => Promise<void>;
};

const ContextoAuth = createContext<Contexto | null>(null);

/**
 * Sessão do front: o access token fica em memória. Ao abrir a página, tenta renovar
 * pelo cookie de refresh (architecture §12). Sem cookie válido, o usuário fica anônimo.
 */
export function ProvedorAutenticacao({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoAutenticacao>({ status: "carregando" });
  const iniciou = useRef(false);

  const carregar = useCallback(async (): Promise<UsuarioAtual> => {
    const usuario = await obterUsuarioAtual();
    setEstado({ status: "autenticado", usuario });
    return usuario;
  }, []);

  useEffect(() => {
    if (iniciou.current) return;
    iniciou.current = true;
    (async () => {
      const token = await restaurarSessao();
      if (!token) return setEstado({ status: "anonimo" });
      await carregar().catch(() => setEstado({ status: "anonimo" }));
    })();
  }, [carregar]);

  const iniciarSessao = useCallback(
    async (resposta: RespostaSessao) => {
      definirToken(resposta.accessToken);
      return carregar();
    },
    [carregar],
  );

  const sair = useCallback(async () => {
    try {
      await encerrarSessao();
    } finally {
      definirToken(null);
      setEstado({ status: "anonimo" });
    }
  }, []);

  const valor = useMemo<Contexto>(
    () => ({
      estado,
      iniciarSessao,
      recarregarUsuario: async () => {
        await carregar();
      },
      sair,
    }),
    [estado, iniciarSessao, carregar, sair],
  );

  return <ContextoAuth.Provider value={valor}>{children}</ContextoAuth.Provider>;
}

export function useAutenticacao(): Contexto {
  const valor = useContext(ContextoAuth);
  if (!valor) throw new Error("useAutenticacao deve ser usado dentro de ProvedorAutenticacao");
  return valor;
}
