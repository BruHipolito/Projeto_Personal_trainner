import pino, { type DestinationStream, type Logger } from "pino";

/**
 * Campos que nunca podem aparecer em log (architecture §5.7).
 * Dados de saúde (relatos, questionário, observações) e credenciais são redigidos.
 */
const CAMPOS_SENSIVEIS = [
  "senha",
  "senhaHash",
  "senha_hash",
  "password",
  "token",
  "accessToken",
  "refreshToken",
  "cookie",
  "authorization",
  "descricao",
  "texto",
  "restricoesTexto",
  "restricoes_texto",
  "questionario",
  "observacao",
] as const;

/**
 * Cabeçalhos HTTP sensíveis, em caminho fixo.
 * Pino só aceita curingas de um nível por vez, então cada campo é gerado
 * na raiz, em um nível e em dois níveis de aninhamento.
 */
export const CAMPOS_REDIGIDOS: string[] = [
  "req.headers.authorization",
  "req.headers.cookie",
  'res.headers["set-cookie"]',
  ...CAMPOS_SENSIVEIS.flatMap((campo) => [campo, `*.${campo}`, `*.*.${campo}`]),
];

export type OpcoesLogger = {
  nivel?: string;
  destino?: DestinationStream;
};

export function criarLogger(opcoes: OpcoesLogger = {}): Logger {
  return pino(
    {
      level: opcoes.nivel ?? "info",
      redact: { paths: CAMPOS_REDIGIDOS, censor: "[REDIGIDO]" },
    },
    opcoes.destino,
  );
}
