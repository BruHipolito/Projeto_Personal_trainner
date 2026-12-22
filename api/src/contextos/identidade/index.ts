import type { Router, RequestHandler } from "express";
import type { DependenciasIdentidade } from "./aplicacao/portas/servicos.js";
import { criarRotasAuth, type LimitesAuth } from "./interface/http/rotasAuth.js";
import { exigirAutenticacao } from "./interface/http/autenticacao.js";

/**
 * API pública do contexto identidade (architecture §4.2: único ponto de importação externa).
 * A composição monta as dependências com adaptadores reais; testes usam adaptadores em memória.
 */
export type ModuloIdentidade = {
  rotas: Router;
  exigirAutenticacao: RequestHandler;
};

export function criarModuloIdentidade(deps: DependenciasIdentidade, limites?: LimitesAuth): ModuloIdentidade {
  return {
    rotas: criarRotasAuth(deps, limites),
    exigirAutenticacao: exigirAutenticacao(deps),
  };
}

export type { DependenciasIdentidade } from "./aplicacao/portas/servicos.js";
export type { UsuarioRepositorio, SessaoRepositorio, TokenAcaoRepositorio } from "./dominio/repositorios.js";
