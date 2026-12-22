import { z } from "zod";

/**
 * Configuração da API, lida e validada na inicialização (architecture §10.1).
 * Se qualquer variável obrigatória faltar ou for inválida, o processo não sobe.
 * A mensagem de erro lista os NOMES das variáveis, nunca os valores.
 */

const ChaveJwtSchema = z
  .object({
    kid: z.string().min(1),
    // 256 bits de segredo: 32 bytes (architecture §5.2).
    segredo: z.string().min(32),
  })
  .strict();

const EsquemaVariaveis = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(3000),

  DATABASE_URL: z.string().startsWith("mysql://"),
  ORIGEM_FRONT: z.url(),

  JWT_CHAVES: z.string().transform((valor, ctx) => {
    try {
      return JSON.parse(valor) as unknown;
    } catch {
      ctx.addIssue({ code: "custom", message: "JWT_CHAVES deve ser um JSON válido" });
      return z.NEVER;
    }
  }).pipe(z.array(ChaveJwtSchema).min(1)),
  JWT_CHAVE_ATIVA: z.string().min(1),

  GOOGLE_CLIENT_ID: z.string().min(1),
  GOOGLE_CLIENT_SECRET: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_REMETENTE: z.string().min(1).default("EloFit <onboarding@resend.dev>"),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  TOKEN_SERVICO_INTERNO: z.string().min(32),
});

export type Configuracao = z.infer<typeof EsquemaVariaveis> & {
  JWT_CHAVES: z.infer<typeof ChaveJwtSchema>[];
};

export class ErroConfiguracao extends Error {
  constructor(readonly variaveis: string[]) {
    super(`Configuração inválida. Verifique: ${variaveis.join(", ")}`);
    this.name = "ErroConfiguracao";
  }
}

/** Nomes das variáveis com problema, sem os valores. */
function variaveisComProblema(erro: z.ZodError): string[] {
  const nomes = erro.issues.map((issue) => String(issue.path[0] ?? "desconhecida"));
  return [...new Set(nomes)];
}

export function carregarConfiguracao(origem: NodeJS.ProcessEnv = process.env): Configuracao {
  const resultado = EsquemaVariaveis.safeParse(origem);
  if (!resultado.success) {
    throw new ErroConfiguracao(variaveisComProblema(resultado.error));
  }

  const dados = resultado.data;
  const kids = dados.JWT_CHAVES.map((chave) => chave.kid);
  if (!kids.includes(dados.JWT_CHAVE_ATIVA)) {
    throw new ErroConfiguracao(["JWT_CHAVE_ATIVA"]);
  }

  return dados as Configuracao;
}
