import express, { type Express } from "express";
import helmet from "helmet";
import cors from "cors";
import { randomUUID } from "node:crypto";
import { pinoHttp } from "pino-http";
import type { Logger } from "pino";
import type { Router } from "express";
import { criarCabecalhosPadrao } from "./compartilhado/interface/http/middlewares/cabecalhos.js";
import { criarManipuladorDeErros, criarManipuladorNaoEncontrado } from "./compartilhado/interface/http/erros/manipuladorDeErros.js";
import { criarRotasSaude, type VerificarBanco } from "./compartilhado/interface/http/rotasSaude.js";
import { VERSAO_API_PREFIXO } from "./configuracao/constantes.js";

/**
 * Fábrica da aplicação Express (architecture §4.2: app.ts sem listen, testável).
 * Não lê variáveis de ambiente diretamente: recebe tudo por parâmetro.
 */

export type OpcoesApp = {
  origemFront: string;
  versaoApi: string;
  logger: Logger;
  verificarBanco: VerificarBanco;
  /** Rotas de negócio, montadas em /api/v1 (architecture §8). */
  rotasApi?: Router;
};

const CABECALHO_REQUEST_ID = "x-request-id";
const TAMANHO_MAXIMO_REQUEST_ID = 64;

export function criarApp(opcoes: OpcoesApp): Express {
  const app = express();

  // Ordem importa: request id e log primeiro, para que todo erro tenha requestId.
  app.disable("x-powered-by");
  app.use(
    pinoHttp({
      logger: opcoes.logger,
      genReqId: (req, res) => {
        const recebido = req.headers[CABECALHO_REQUEST_ID];
        const id =
          typeof recebido === "string" && recebido.length > 0 && recebido.length <= TAMANHO_MAXIMO_REQUEST_ID
            ? recebido
            : randomUUID();
        res.setHeader("X-Request-Id", id);
        return id;
      },
      // Não registra corpo nem cabeçalhos: podem conter dados de saúde ou credenciais (architecture §5.7).
      serializers: {
        req: (req) => ({ id: req.id, method: req.method, url: req.url }),
        res: (res) => ({ statusCode: res.statusCode }),
      },
    }),
  );

  app.use(
    helmet({
      strictTransportSecurity: { maxAge: 31536000, includeSubDomains: true },
      referrerPolicy: { policy: "no-referrer" },
    }),
  );

  // Lista fechada: só a origem do front, sem "*" (architecture §5.7).
  app.use(
    cors({
      origin: opcoes.origemFront,
      credentials: true,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    }),
  );

  app.use(criarCabecalhosPadrao(opcoes.versaoApi));
  app.use(express.json({ limit: "100kb" }));

  app.use(criarRotasSaude(opcoes.verificarBanco));

  if (opcoes.rotasApi) app.use(VERSAO_API_PREFIXO, opcoes.rotasApi);

  app.use(criarManipuladorNaoEncontrado());
  app.use(criarManipuladorDeErros(opcoes.logger));

  return app;
}
