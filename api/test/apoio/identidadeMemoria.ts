import { criarApp } from "../../src/app.js";
import { criarLogger } from "../../src/compartilhado/infraestrutura/logger/logger.js";
import { criarModuloIdentidade } from "../../src/contextos/identidade/index.js";
import { criarBcryptHasher } from "../../src/contextos/identidade/infraestrutura/BcryptHasher.js";
import { criarJoseTokenAcesso } from "../../src/contextos/identidade/infraestrutura/JoseTokenAcesso.js";
import { geradorCriptografico } from "../../src/contextos/identidade/infraestrutura/GeradorCriptografico.js";
import { Usuario, type DadosUsuario } from "../../src/contextos/identidade/dominio/Usuario.js";
import { Sessao, type DadosSessao, type MotivoRevogacao } from "../../src/contextos/identidade/dominio/Sessao.js";
import { TokenAcao, type DadosTokenAcao, type TipoTokenAcao } from "../../src/contextos/identidade/dominio/TokenAcao.js";
import { EmailJaCadastrado } from "../../src/contextos/identidade/dominio/erros.js";
import type { DependenciasIdentidade, EmailPort, GeradorIdentificadores, IdentidadeGoogle } from "../../src/contextos/identidade/aplicacao/portas/servicos.js";
import type { Relogio } from "../../src/compartilhado/dominio/Relogio.js";
import type { Express } from "express";

/** Relógio controlável para testar prazos. */
export function criarRelogioFixo(inicio: Date) {
  let atual = inicio.getTime();
  return {
    agora: () => new Date(atual),
    avancar: (ms: number) => {
      atual += ms;
    },
  } satisfies Relogio & { avancar: (ms: number) => void };
}

export type RelogioFixo = ReturnType<typeof criarRelogioFixo>;

export const SEGREDO_TESTE = "segredo-de-teste-com-mais-de-32-caracteres!!";
export const ORIGEM_TESTE = "http://localhost:5173";

/** Adaptadores em memória com as mesmas regras dos repositórios Prisma (e-mail único, uso atômico). */
export function criarDependenciasMemoria(relogio: RelogioFixo) {
  const usuarios = new Map<string, DadosUsuario>();
  const termos: { usuarioUuid: string; tipo: string; versao: string }[] = [];
  const sessoes = new Map<string, DadosSessao>();
  const refresh = new Map<string, { sessaoUuid: string; usado: boolean }>();
  const tokens = new Map<string, DadosTokenAcao>();
  const emails: { para: string; assunto: string; texto: string }[] = [];
  let emailFalha = false;

  const email: EmailPort = {
    async enviar(mensagem) {
      if (emailFalha) throw new Error("falha simulada de envio");
      emails.push(mensagem);
    },
  };

  /** Identidades Google por ID token. Um token não mapeado é inválido. */
  const googleIdentidades = new Map<string, IdentidadeGoogle>();

  const deps: DependenciasIdentidade = {
    google: {
      async verificarIdToken(idToken) {
        return googleIdentidades.get(idToken) ?? null;
      },
    },
    usuarios: {
      async buscarPorEmail(e) {
        const achado = [...usuarios.values()].find((u) => u.email === e);
        return achado ? Usuario.reidratar({ ...achado }) : null;
      },
      async buscarPorGoogleSub(sub) {
        const achado = [...usuarios.values()].find((u) => u.googleSub === sub);
        return achado ? Usuario.reidratar({ ...achado }) : null;
      },
      async buscarPorUuid(uuid) {
        const d = usuarios.get(uuid);
        return d ? Usuario.reidratar({ ...d }) : null;
      },
      async salvar(usuario) {
        const d = usuario.paraDados();
        const outro = [...usuarios.values()].find((u) => u.email === d.email && u.uuid !== d.uuid);
        if (outro) throw new EmailJaCadastrado();
        usuarios.set(d.uuid, d);
      },
      async registrarTermos(usuarioUuid, aceites) {
        for (const a of aceites) termos.push({ usuarioUuid, tipo: a.tipo, versao: a.versao });
      },
    },
    sessoes: {
      async buscarPorUuid(uuid) {
        const d = sessoes.get(uuid);
        return d ? Sessao.reidratar({ ...d }) : null;
      },
      async salvar(sessao) {
        sessoes.set(sessao.uuid, sessao.paraDados());
      },
      async criarRefresh(sessaoUuid, hash) {
        refresh.set(hash, { sessaoUuid, usado: false });
      },
      async buscarRefresh(hash) {
        const r = refresh.get(hash);
        return r ? { sessaoUuid: r.sessaoUuid, usado: r.usado } : null;
      },
      async marcarRefreshUsado(hash) {
        const r = refresh.get(hash);
        if (!r || r.usado) return false;
        r.usado = true;
        return true;
      },
      async revogarTodasDoUsuario(usuarioUuid, motivo: MotivoRevogacao, agora) {
        for (const [uuid, s] of sessoes) {
          if (s.usuarioUuid === usuarioUuid && !s.revogadaEm) {
            sessoes.set(uuid, { ...s, revogadaEm: agora, motivoRevogacao: motivo });
          }
        }
      },
    },
    tokens: {
      async salvar(token) {
        const d = token.paraDados();
        tokens.set(d.tokenHash, d);
      },
      async buscarPorHash(hash) {
        const d = tokens.get(hash);
        return d ? TokenAcao.reidratar({ ...d }) : null;
      },
      async contarCriadosDesde(usuarioUuid, tipo: TipoTokenAcao, desde) {
        return [...tokens.values()].filter((t) => t.usuarioUuid === usuarioUuid && t.tipo === tipo && t.criadoEm >= desde).length;
      },
    },
    hasher: criarBcryptHasher(4), // custo mínimo do bcrypt: testes rápidos, mesmo código de produção
    acesso: criarJoseTokenAcesso([{ kid: "k1", segredo: SEGREDO_TESTE }], "k1"),
    email,
    ids: geradorCriptografico satisfies GeradorIdentificadores,
    relogio,
    origemFront: ORIGEM_TESTE,
  };

  return {
    deps,
    googleIdentidades,
    usuarios,
    sessoes,
    emails,
    termos,
    falharEnvioEmail: (falha: boolean) => {
      emailFalha = falha;
    },
    /** Extrai o token do último e-mail que contém `?token=` (o token em texto só existe no e-mail). */
    ultimoToken(): string {
      const ultimo = [...emails].reverse().find((m) => m.texto.includes("token="));
      const achado = ultimo?.texto.match(/token=([A-Za-z0-9_-]+)/);
      if (!achado?.[1]) throw new Error("nenhum e-mail com token");
      return achado[1];
    },
  };
}

export function criarAppDeTeste(opcoes: { limites?: { loginPorJanela: number; cadastroPorHora: number } } = {}) {
  const relogio = criarRelogioFixo(new Date("2026-06-01T12:00:00Z"));
  const memoria = criarDependenciasMemoria(relogio);
  const modulo = criarModuloIdentidade(memoria.deps, opcoes.limites);
  const app: Express = criarApp({
    origemFront: ORIGEM_TESTE,
    versaoApi: "teste",
    logger: criarLogger({ nivel: "silent" }),
    verificarBanco: () => Promise.resolve(true),
    rotasApi: modulo.rotas,
  });
  return { app, relogio, ...memoria };
}

export { Sessao, TokenAcao };
