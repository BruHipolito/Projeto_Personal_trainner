import type { Papel } from "../../dominio/Usuario.js";
import type { Relogio } from "../../../../compartilhado/dominio/Relogio.js";
import type { SessaoRepositorio, TokenAcaoRepositorio, UsuarioRepositorio } from "../../dominio/repositorios.js";

/** Portas de serviços externos e utilitários (implementadas em infraestrutura/). */

export interface HasherSenha {
  gerar(senha: string): Promise<string>;
  comparar(senha: string, hash: string): Promise<boolean>;
}

export type ClaimsAcesso = { usuarioUuid: string; sessaoUuid: string; papel: Papel };

export interface TokenAcessoPort {
  emitir(claims: ClaimsAcesso): Promise<{ token: string; expiraEm: Date }>;
  /** Retorna as claims se a assinatura, o emissor, o público e a expiração forem válidos. */
  verificar(token: string): Promise<ClaimsAcesso | null>;
}

export interface EmailPort {
  enviar(mensagem: { para: string; assunto: string; texto: string }): Promise<void>;
}

export type IdentidadeGoogle = { sub: string; email: string; emailVerificado: boolean; nome: string };

/** Valida o ID token emitido pelo Google (Identity Services). Retorna null se for inválido. */
export interface GoogleAuthPort {
  verificarIdToken(idToken: string): Promise<IdentidadeGoogle | null>;
}

export interface GeradorIdentificadores {
  uuid(): string;
  /** Token opaco de 256 bits. O hash é o que vai para o banco. */
  tokenOpaco(): { valor: string; hash: string };
  hashDe(valor: string): string;
}

export type DependenciasIdentidade = {
  usuarios: UsuarioRepositorio;
  sessoes: SessaoRepositorio;
  tokens: TokenAcaoRepositorio;
  hasher: HasherSenha;
  acesso: TokenAcessoPort;
  email: EmailPort;
  google: GoogleAuthPort;
  ids: GeradorIdentificadores;
  relogio: Relogio;
  origemFront: string;
};
