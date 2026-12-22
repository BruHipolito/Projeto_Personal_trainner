import type { Usuario } from "./Usuario.js";
import type { Sessao, MotivoRevogacao } from "./Sessao.js";
import type { TokenAcao, TipoTokenAcao } from "./TokenAcao.js";

/** Portas de persistência do contexto identidade (implementadas em infraestrutura/). */

export interface UsuarioRepositorio {
  buscarPorEmail(email: string): Promise<Usuario | null>;
  buscarPorUuid(uuid: string): Promise<Usuario | null>;
  buscarPorGoogleSub(googleSub: string): Promise<Usuario | null>;
  salvar(usuario: Usuario): Promise<void>;
  registrarTermos(usuarioUuid: string, aceites: { tipo: "TERMOS_USO" | "POLITICA_PRIVACIDADE"; versao: string; aceitoEm: Date }[]): Promise<void>;
}

export interface SessaoRepositorio {
  buscarPorUuid(uuid: string): Promise<Sessao | null>;
  salvar(sessao: Sessao): Promise<void>;
  /** Cria o refresh token (guardado só como hash) vinculado à sessão. */
  criarRefresh(sessaoUuid: string, tokenHash: string, agora: Date): Promise<void>;
  /** Retorna a sessão do refresh e se ele já foi usado, ou null se não existir. */
  buscarRefresh(tokenHash: string): Promise<{ sessaoUuid: string; usado: boolean } | null>;
  /** Marca como usado de forma atômica. Retorna false se outro uso venceu a corrida. */
  marcarRefreshUsado(tokenHash: string, agora: Date): Promise<boolean>;
  /** Revoga todas as sessões ativas do usuário. */
  revogarTodasDoUsuario(usuarioUuid: string, motivo: MotivoRevogacao, agora: Date): Promise<void>;
}

export interface TokenAcaoRepositorio {
  salvar(token: TokenAcao): Promise<void>;
  buscarPorHash(tokenHash: string): Promise<TokenAcao | null>;
  contarCriadosDesde(usuarioUuid: string, tipo: TipoTokenAcao, desde: Date): Promise<number>;
}
