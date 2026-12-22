import type { ReactNode } from "react";
import { Navigate } from "react-router";
import { useAutenticacao } from "../../autenticacao/ContextoAutenticacao";
import type { Papel } from "../../api/identidade";

/**
 * Guarda de rota no front (architecture §12): melhora a experiência, a segurança está na API.
 * Sem sessão, manda para o login. Perfil errado, manda para a tela inicial.
 */
export function RotaProtegida({ papel, children }: { papel?: Papel; children: ReactNode }) {
  const { estado } = useAutenticacao();
  if (estado.status === "carregando") return <main className="pagina-provisoria"><p>Carregando…</p></main>;
  if (estado.status === "anonimo") return <Navigate to="/entrar" replace />;
  if (papel && estado.usuario.papel !== papel) return <Navigate to="/" replace />;
  return <>{children}</>;
}

/** Destino padrão depois de entrar, conforme o perfil. */
export function destinoDoPapel(papel: Papel): string {
  return papel === "PERSONAL" ? "/personal/painel" : "/aluno";
}
