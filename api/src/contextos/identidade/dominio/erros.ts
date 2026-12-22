import { ErroAcesso, ErroAplicacao, ErroDominio } from "../../../compartilhado/dominio/erros/erros.js";

/**
 * Erros do contexto identidade. Mensagens em pt-BR, sem dado pessoal (E-xx de use-cases.md).
 */

export class EmailInvalido extends ErroDominio {
  constructor() {
    super("IDENTIDADE.EMAIL_INVALIDO", "Informe um e-mail válido.");
  }
}

export class NomeInvalido extends ErroDominio {
  constructor() {
    super("IDENTIDADE.NOME_INVALIDO", "O nome deve ter entre 2 e 100 caracteres.");
  }
}

export class SenhaFraca extends ErroDominio {
  constructor(readonly requisitos: string[]) {
    super("IDENTIDADE.SENHA_FRACA", "A senha não atende aos requisitos.");
  }
}

export class SenhaIgualAnterior extends ErroDominio {
  constructor() {
    super("IDENTIDADE.SENHA_IGUAL_A_ANTERIOR", "A nova senha deve ser diferente da anterior.");
  }
}

export class TermosNaoAceitos extends ErroDominio {
  constructor() {
    super("IDENTIDADE.TERMOS_NAO_ACEITOS", "É preciso aceitar os Termos de Uso e a Política de Privacidade.");
  }
}

export class EmailJaCadastrado extends ErroAplicacao {
  constructor() {
    super("IDENTIDADE.EMAIL_JA_CADASTRADO", "Já existe uma conta com este e-mail. Deseja entrar?", 409);
  }
}

export class CredenciaisInvalidas extends ErroAcesso {
  constructor() {
    super("IDENTIDADE.CREDENCIAIS_INVALIDAS", "E-mail ou senha incorretos.", 401);
  }
}

export class ContaBloqueada extends ErroDominio {
  constructor(readonly minutosRestantes: number) {
    super("IDENTIDADE.CONTA_BLOQUEADA", "Conta temporariamente bloqueada por excesso de tentativas.", 403);
  }
}

export class EmailNaoConfirmado extends ErroDominio {
  constructor() {
    super("IDENTIDADE.EMAIL_NAO_CONFIRMADO", "Confirme seu e-mail para entrar.", 403);
  }
}

export class TokenInvalido extends ErroDominio {
  constructor() {
    super("IDENTIDADE.TOKEN_INVALIDO", "Este link expirou ou já foi usado. Solicite um novo.", 422);
  }
}

export class SenhaAtualIncorreta extends ErroDominio {
  constructor() {
    super("IDENTIDADE.SENHA_ATUAL_INCORRETA", "Senha atual incorreta.", 422);
  }
}

export class SessaoInvalida extends ErroAcesso {
  constructor() {
    super("IDENTIDADE.SESSAO_INVALIDA", "Sua sessão expirou. Entre novamente.", 401);
  }
}

export class NaoAutenticado extends ErroAcesso {
  constructor() {
    super("AUTENTICACAO.NAO_AUTENTICADO", "Entre para continuar.", 401);
  }
}
