import { DIAS_SESSAO_ABSOLUTA, DIAS_SESSAO_INATIVA } from "../../../configuracao/constantes.js";
export type MotivoRevogacao = "LOGOUT" | "TROCA_SENHA" | "TODOS_DISPOSITIVOS" | "REUSO_DETECTADO" | "EXPIRADA" | "CONTA_EXCLUIDA";

export type DadosSessao = {
  uuid: string;
  usuarioUuid: string;
  criadaEm: Date;
  ultimoUsoEm: Date;
  expiraAbsolutaEm: Date;
  revogadaEm: Date | null;
  motivoRevogacao: MotivoRevogacao | null;
  userAgentResumo: string | null;
  ipHash: string | null;
};

const MS_POR_DIA = 86_400_000;

/** Agregado Sessao: uma sessão de login, com família de refresh tokens. RN-03.2 e architecture §5.4. */
export class Sessao {
  private constructor(private dados: DadosSessao) {}

  static nova(params: Omit<DadosSessao, "ultimoUsoEm" | "expiraAbsolutaEm" | "revogadaEm" | "motivoRevogacao" | "criadaEm"> & { agora: Date }): Sessao {
    return new Sessao({
      uuid: params.uuid,
      usuarioUuid: params.usuarioUuid,
      criadaEm: params.agora,
      ultimoUsoEm: params.agora,
      expiraAbsolutaEm: new Date(params.agora.getTime() + DIAS_SESSAO_ABSOLUTA * MS_POR_DIA),
      revogadaEm: null,
      motivoRevogacao: null,
      userAgentResumo: params.userAgentResumo,
      ipHash: params.ipHash,
    });
  }

  static reidratar(dados: DadosSessao): Sessao {
    return new Sessao({ ...dados });
  }

  get uuid(): string { return this.dados.uuid; }
  get usuarioUuid(): string { return this.dados.usuarioUuid; }
  get revogada(): boolean { return this.dados.revogadaEm !== null; }

  estaAtivaEm(agora: Date): boolean {
    if (this.dados.revogadaEm) return false;
    const limiteInatividade = this.dados.ultimoUsoEm.getTime() + DIAS_SESSAO_INATIVA * MS_POR_DIA;
    return agora.getTime() < limiteInatividade && agora.getTime() < this.dados.expiraAbsolutaEm.getTime();
  }

  registrarUso(agora: Date): void {
    this.dados.ultimoUsoEm = agora;
  }

  revogar(motivo: MotivoRevogacao, agora: Date): void {
    if (this.dados.revogadaEm) return;
    this.dados.revogadaEm = agora;
    this.dados.motivoRevogacao = motivo;
  }

  paraDados(): DadosSessao {
    return { ...this.dados };
  }
}
