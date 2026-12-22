import { TENTATIVAS_ATE_BLOQUEIO, MINUTOS_BLOQUEIO } from "../../../configuracao/constantes.js";
import type { Email } from "./Email.js";
import type { Nome } from "./Nome.js";

export type Papel = "PERSONAL" | "ALUNO";

export type DadosUsuario = {
  uuid: string;
  papel: Papel;
  nome: string;
  email: string;
  senhaHash: string | null;
  /** Identificador estável da conta Google (RN-02.6). Nulo em contas só com senha. */
  googleSub: string | null;
  emailConfirmadoEm: Date | null;
  tentativasFalhas: number;
  bloqueadoAte: Date | null;
  senhaAlteradaEm: Date | null;
  criadoEm: Date;
};

const MS_POR_MINUTO = 60_000;

/**
 * Agregado Usuario (architecture §4.2). Regras de login e bloqueio ficam aqui,
 * sem tocar em banco ou relógio do sistema.
 */
export class Usuario {
  private constructor(private dados: DadosUsuario) {}

  static novo(params: { uuid: string; papel: Papel; nome: Nome; email: Email; senhaHash: string | null; googleSub?: string | null; criadoEm: Date }): Usuario {
    return new Usuario({
      uuid: params.uuid,
      papel: params.papel,
      nome: params.nome.valor,
      email: params.email.valor,
      senhaHash: params.senhaHash,
      googleSub: params.googleSub ?? null,
      emailConfirmadoEm: null,
      tentativasFalhas: 0,
      bloqueadoAte: null,
      senhaAlteradaEm: null,
      criadoEm: params.criadoEm,
    });
  }

  static reidratar(dados: DadosUsuario): Usuario {
    return new Usuario({ ...dados });
  }

  get uuid(): string { return this.dados.uuid; }
  get papel(): Papel { return this.dados.papel; }
  get nome(): string { return this.dados.nome; }
  get email(): string { return this.dados.email; }
  get senhaHash(): string | null { return this.dados.senhaHash; }
  get googleSub(): string | null { return this.dados.googleSub; }
  get emailConfirmado(): boolean { return this.dados.emailConfirmadoEm !== null; }
  get bloqueadoAte(): Date | null { return this.dados.bloqueadoAte; }

  /** Conta com senha e e-mail confirmado: pode entrar por senha (RN-02.5). */
  podeEntrarPorSenha(): boolean {
    return this.dados.senhaHash !== null && this.emailConfirmado;
  }

  bloqueadoEm(agora: Date): boolean {
    return this.dados.bloqueadoAte !== null && this.dados.bloqueadoAte.getTime() > agora.getTime();
  }

  minutosDeBloqueioRestantes(agora: Date): number {
    if (!this.dados.bloqueadoAte) return 0;
    return Math.max(1, Math.ceil((this.dados.bloqueadoAte.getTime() - agora.getTime()) / MS_POR_MINUTO));
  }

  /** RN-03.1: a décima falha seguida bloqueia por 15 minutos e reinicia a contagem. */
  registrarFalhaLogin(agora: Date): void {
    const proximas = this.dados.tentativasFalhas + 1;
    if (proximas >= TENTATIVAS_ATE_BLOQUEIO) {
      this.dados.bloqueadoAte = new Date(agora.getTime() + MINUTOS_BLOQUEIO * MS_POR_MINUTO);
      this.dados.tentativasFalhas = 0;
    } else {
      this.dados.tentativasFalhas = proximas;
    }
  }

  registrarSucessoLogin(): void {
    this.dados.tentativasFalhas = 0;
    this.dados.bloqueadoAte = null;
  }

  /** Troca o e-mail depois de confirmado (RN-17.3). */
  alterarEmail(email: Email): void {
    this.dados.email = email.valor;
  }

  confirmarEmail(agora: Date): void {
    this.dados.emailConfirmadoEm ??= agora;
  }

  definirSenha(hash: string, agora: Date): void {
    this.dados.senhaHash = hash;
    this.dados.senhaAlteradaEm = agora;
    this.registrarSucessoLogin();
  }

  paraDados(): DadosUsuario {
    return { ...this.dados };
  }
}
