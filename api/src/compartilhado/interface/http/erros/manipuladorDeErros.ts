import type { ErrorRequestHandler, RequestHandler } from "express";
import type { Logger } from "pino";
import { ErroBase, ErroInfraestrutura } from "../../../dominio/erros/erros.js";

/**
 * Converte erros em Problem Details (RFC 9457, architecture §7.3).
 * Nunca envia stack trace, mensagem de SQL ou detalhe interno (architecture §5.7).
 */

const BASE_TIPOS = "https://elofit.app/erros/";

function slugDoCodigo(codigo: string): string {
  return codigo.toLowerCase().replace(/\./g, "/").replace(/_/g, "-");
}

export function criarManipuladorNaoEncontrado(): RequestHandler {
  return (req, res) => {
    res
      .status(404)
      .type("application/problem+json")
      .json({
        type: `${BASE_TIPOS}rota/nao-encontrada`,
        title: "Rota não encontrada",
        status: 404,
        code: "ROTA.NAO_ENCONTRADA",
        detail: "Não existe nada neste endereço.",
        instance: req.originalUrl,
        requestId: req.id,
      });
  };
}

export function criarManipuladorDeErros(logger: Logger): ErrorRequestHandler {
  return (erro: unknown, req, res, next) => {
    if (res.headersSent) {
      next(erro);
      return;
    }

    const base = erro instanceof ErroBase ? erro : new ErroInfraestrutura("INTERNO.ERRO", "Erro interno.");

    if (base instanceof ErroInfraestrutura || base.status >= 500) {
      // Registra o erro real, mas sem corpo da requisição (dados de saúde podem estar nele).
      logger.error({ err: erro, requestId: req.id, codigo: base.codigo }, "falha na requisição");
    }

    const status = base.status;
    const corpo = {
      type: `${BASE_TIPOS}${slugDoCodigo(base.codigo)}`,
      title: titulo(status),
      status,
      code: base.codigo,
      detail: status >= 500 ? "Algo deu errado do nosso lado. Tente novamente." : base.message,
      instance: req.originalUrl,
      requestId: req.id,
    };

    res.status(status).type("application/problem+json").json(corpo);
  };
}

function titulo(status: number): string {
  const titulos: Record<number, string> = {
    401: "Não autenticado",
    403: "Acesso negado",
    404: "Não encontrado",
    409: "Conflito",
    412: "Dados desatualizados",
    422: "Dados inválidos",
    423: "Bloqueado temporariamente",
    503: "Serviço indisponível",
  };
  return titulos[status] ?? (status >= 500 ? "Erro interno" : "Requisição inválida");
}
