/**
 * Erros tipados da aplicação (architecture §11.2).
 * Todo erro carrega um `codigo` estável no formato DOMINIO.CODIGO (architecture §7.4).
 * A mensagem (`message`) é em português e pode ser mostrada ao usuário. Nunca inclua dado pessoal ou de saúde nela.
 */

export abstract class ErroBase extends Error {
  abstract readonly status: number;

  constructor(
    readonly codigo: string,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = new.target.name;
  }
}

/** Regra de negócio violada (400 a 422). */
export class ErroDominio extends ErroBase {
  readonly status: number;

  constructor(codigo: string, mensagem: string, status = 422) {
    super(codigo, mensagem);
    this.status = status;
  }
}

/** Falha de caso de uso que não é regra de domínio, como conflito ou não encontrado. */
export class ErroAplicacao extends ErroBase {
  readonly status: number;

  constructor(codigo: string, mensagem: string, status = 409) {
    super(codigo, mensagem);
    this.status = status;
  }
}

/** Falha de infraestrutura, como banco ou serviço externo. Vira 500 genérico ou 503. */
export class ErroInfraestrutura extends ErroBase {
  readonly status: number;

  constructor(codigo: string, mensagem: string, status = 500) {
    super(codigo, mensagem);
    this.status = status;
  }
}

/** Requisição com formato inválido, segundo o schema Zod de entrada. */
export class ErroValidacao extends ErroDominio {
  constructor(readonly campos: string[]) {
    super("VALIDACAO.INVALIDA", "Revise os campos informados.", 422);
  }
}

/** Acesso negado por papel ou autenticação (401 e 403). Não revela a existência do recurso. */
export class ErroAcesso extends ErroAplicacao {
  constructor(codigo: string, mensagem: string, status: 401 | 403 | 404) {
    super(codigo, mensagem, status);
  }
}
