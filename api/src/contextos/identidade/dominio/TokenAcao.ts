export type TipoTokenAcao = "CONFIRMAR_EMAIL" | "REDEFINIR_SENHA";

export type DadosTokenAcao = {
  usuarioUuid: string;
  tipo: TipoTokenAcao;
  tokenHash: string;
  expiraEm: Date;
  usadoEm: Date | null;
  criadoEm: Date;
};

/** Token de uso único (RN-02A.2, RN-14.1). Guarda somente o hash SHA-256. */
export class TokenAcao {
  private constructor(private dados: DadosTokenAcao) {}

  static novo(params: { usuarioUuid: string; tipo: TipoTokenAcao; tokenHash: string; validadeMs: number; agora: Date }): TokenAcao {
    return new TokenAcao({
      usuarioUuid: params.usuarioUuid,
      tipo: params.tipo,
      tokenHash: params.tokenHash,
      expiraEm: new Date(params.agora.getTime() + params.validadeMs),
      usadoEm: null,
      criadoEm: params.agora,
    });
  }

  static reidratar(dados: DadosTokenAcao): TokenAcao {
    return new TokenAcao({ ...dados });
  }

  get usuarioUuid(): string { return this.dados.usuarioUuid; }
  get tipo(): TipoTokenAcao { return this.dados.tipo; }
  get tokenHash(): string { return this.dados.tokenHash; }

  /** Válido se não foi usado e ainda não expirou. */
  valido(agora: Date): boolean {
    return this.dados.usadoEm === null && agora.getTime() < this.dados.expiraEm.getTime();
  }

  marcarUsado(agora: Date): void {
    this.dados.usadoEm = agora;
  }

  paraDados(): DadosTokenAcao {
    return { ...this.dados };
  }
}
