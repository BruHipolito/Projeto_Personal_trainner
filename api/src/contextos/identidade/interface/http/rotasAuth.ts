import { Router, type Request, type Response, type NextFunction } from "express";
import { z } from "zod";
import { rateLimit } from "express-rate-limit";
import { validar } from "../../../../compartilhado/interface/http/middlewares/validar.js";
import { ErroAcesso, ErroDominio } from "../../../../compartilhado/dominio/erros/erros.js";
import type { DependenciasIdentidade } from "../../aplicacao/portas/servicos.js";
import * as cadastro from "../../aplicacao/casos-de-uso/cadastro.js";
import * as senha from "../../aplicacao/casos-de-uso/senha.js";
import * as google from "../../aplicacao/casos-de-uso/google.js";
import * as conta from "../../aplicacao/casos-de-uso/conta.js";
import * as sessao from "../../aplicacao/casos-de-uso/sessao.js";
import type { Papel } from "../../dominio/Usuario.js";
import { exigirAutenticacao } from "./autenticacao.js";
import { definirCookieRefresh, limparCookieRefresh, lerCookieRefresh } from "./cookieRefresh.js";
import { SessaoInvalida } from "../../dominio/erros.js";

/** Schemas estritos: campo fora da lista gera erro (architecture §5.7). */
const SchemaCadastro = z.object({
  nome: z.string(),
  email: z.string(),
  senha: z.string(),
  aceitouTermos: z.boolean(),
}).strict();

const SchemaEmail = z.object({ email: z.string() }).strict();
const SchemaToken = z.object({ token: z.string().min(1).max(200) }).strict();
const SchemaLogin = z.object({ email: z.string(), senha: z.string().min(1).max(72) }).strict();
const SchemaTrocaSenha = z.object({ senhaAtual: z.string().min(1).max(72), novaSenha: z.string().max(72) }).strict();
const SchemaGoogle = z.object({ idToken: z.string().min(1).max(4096) }).strict();
const SchemaGoogleCadastro = z.object({ idToken: z.string().min(1).max(4096), aceitouTermos: z.boolean() }).strict();
const SchemaTrocaEmail = z.object({ senhaAtual: z.string().min(1).max(72), novoEmail: z.string().max(254) }).strict();
const SchemaRedefinir = z.object({ token: z.string().min(1).max(200), novaSenha: z.string().max(72) }).strict();

export type LimitesAuth = {
  /** Login: por IP a cada 15 minutos (architecture §5.5). */
  loginPorJanela: number;
  /** Cadastro, reenvio e recuperação: por IP por hora (architecture §5.5). */
  cadastroPorHora: number;
};

export const LIMITES_PADRAO: LimitesAuth = { loginPorJanela: 20, cadastroPorHora: 5 };

/** Resposta 429 em Problem Details, pelo mesmo manipulador dos demais erros. */
function limitador(janelaMs: number, limite: number) {
  return rateLimit({
    windowMs: janelaMs,
    limit: limite,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req: Request, _res: Response, next: NextFunction) =>
      next(new ErroDominio("LIMITE.EXCEDIDO", "Muitas tentativas. Aguarde alguns minutos e tente de novo.", 429)),
  });
}

/** Origem da requisição precisa ser a do front (CSRF, architecture §5.7). */
function exigirOrigemFront(origemFront: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (req.headers.origin !== origemFront) return next(new ErroAcesso("AUTENTICACAO.ORIGEM_NAO_PERMITIDA", "Requisição não permitida.", 403));
    next();
  };
}

function contextoRequisicao(req: Request): { userAgentResumo: string | null; ipHash: string | null } {
  const ua = req.headers["user-agent"];
  return {
    userAgentResumo: typeof ua === "string" ? ua.slice(0, 120) : null,
    ipHash: null, // preenchido quando o hash com sal do IP estiver configurado (architecture §9.5)
  };
}

export function criarRotasAuth(d: DependenciasIdentidade, limites: LimitesAuth = LIMITES_PADRAO): Router {
  const rotas = Router();
  const limiteLogin = limitador(15 * 60_000, limites.loginPorJanela);
  const limiteCadastro = limitador(60 * 60_000, limites.cadastroPorHora);
  const guardAutenticado = exigirAutenticacao(d);

  const cadastrarPerfil = (papel: Papel) =>
    [
      limiteCadastro,
      validar({ body: SchemaCadastro }),
      async (req: Request, res: Response) => {
        const resultado = await cadastro.cadastrar(d, { ...req.body, papel });
        res.status(201).json({ uuid: resultado.uuid, emailEnviado: resultado.emailEnviado });
      },
    ];
  rotas.post("/auth/cadastro/personal", ...cadastrarPerfil("PERSONAL"));
  rotas.post("/auth/cadastro/aluno", ...cadastrarPerfil("ALUNO"));

  rotas.post("/auth/confirmar-email", validar({ body: SchemaToken }), async (req, res) => {
    await cadastro.confirmarEmail(d, req.body.token);
    res.status(204).end();
  });

  rotas.post("/auth/reenviar-confirmacao", limiteCadastro, validar({ body: SchemaEmail }), async (req, res) => {
    await cadastro.reenviarConfirmacao(d, req.body.email);
    res.status(202).end();
  });

  rotas.post("/auth/login", limiteLogin, validar({ body: SchemaLogin }), async (req, res) => {
    const resultado = await sessao.entrar(d, { email: req.body.email, senha: req.body.senha, ...contextoRequisicao(req) });
    definirCookieRefresh(res, resultado.refreshToken);
    res.status(200).json({ accessToken: resultado.accessToken, accessExpiraEm: resultado.accessExpiraEm, papel: resultado.papel });
  });

  rotas.post("/auth/refresh", exigirOrigemFront(d.origemFront), async (req, res) => {
    const refresh = lerCookieRefresh(req);
    if (!refresh) throw new SessaoInvalida();
    const resultado = await sessao.renovarSessao(d, refresh);
    definirCookieRefresh(res, resultado.refreshToken);
    res.status(200).json({ accessToken: resultado.accessToken, accessExpiraEm: resultado.accessExpiraEm });
  });

  rotas.post("/auth/logout", exigirOrigemFront(d.origemFront), async (req, res) => {
    const refresh = lerCookieRefresh(req);
    if (refresh) await sessao.encerrarPorRefresh(d, refresh);
    limparCookieRefresh(res);
    res.status(204).end();
  });

  rotas.get("/auth/eu", guardAutenticado, async (req, res) => {
    res.status(200).json(await sessao.obterUsuario(d, req.autenticacao!.usuarioUuid));
  });

  rotas.post("/auth/trocar-senha", guardAutenticado, validar({ body: SchemaTrocaSenha }), async (req, res) => {
    await senha.trocarSenha(d, { usuarioUuid: req.autenticacao!.usuarioUuid, senhaAtual: req.body.senhaAtual, novaSenha: req.body.novaSenha });
    limparCookieRefresh(res);
    res.status(204).end();
  });

  rotas.post("/auth/esqueci-senha", limiteCadastro, validar({ body: SchemaEmail }), async (req, res) => {
    await senha.solicitarRedefinicaoSenha(d, req.body.email);
    res.status(202).end();
  });

  rotas.post("/auth/redefinir-senha", limiteCadastro, validar({ body: SchemaRedefinir }), async (req, res) => {
    await senha.redefinirSenha(d, { token: req.body.token, novaSenha: req.body.novaSenha });
    res.status(204).end();
  });

  rotas.post("/auth/google/entrar", limiteLogin, validar({ body: SchemaGoogle }), async (req, res) => {
    const resultado = await google.entrarComGoogle(d, req.body.idToken, contextoRequisicao(req));
    definirCookieRefresh(res, resultado.refreshToken);
    res.status(200).json({ accessToken: resultado.accessToken, accessExpiraEm: resultado.accessExpiraEm, papel: resultado.papel });
  });

  for (const [perfil, papelPerfil] of [["personal", "PERSONAL"], ["aluno", "ALUNO"]] as const) {
    rotas.post(`/auth/google/cadastro/${perfil}`, limiteCadastro, validar({ body: SchemaGoogleCadastro }), async (req, res) => {
      const resultado = await google.cadastrarComGoogle(d, { idToken: req.body.idToken, papel: papelPerfil, aceitouTermos: req.body.aceitouTermos }, contextoRequisicao(req));
      definirCookieRefresh(res, resultado.refreshToken);
      res.status(201).json({ accessToken: resultado.accessToken, accessExpiraEm: resultado.accessExpiraEm, papel: resultado.papel });
    });
  }

  rotas.post("/auth/trocar-email", guardAutenticado, validar({ body: SchemaTrocaEmail }), async (req, res) => {
    await conta.solicitarTrocaEmail(d, { usuarioUuid: req.autenticacao!.usuarioUuid, senhaAtual: req.body.senhaAtual, novoEmail: req.body.novoEmail });
    res.status(202).end();
  });

  return rotas;
}

