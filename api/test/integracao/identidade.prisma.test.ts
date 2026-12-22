import { describe, expect, it, beforeAll, afterAll, beforeEach } from "vitest";
import { PrismaClient } from "@prisma/client";
import { criarPrismaUsuarioRepositorio } from "../../src/contextos/identidade/infraestrutura/PrismaUsuarioRepositorio.js";
import { criarPrismaSessaoRepositorio } from "../../src/contextos/identidade/infraestrutura/PrismaSessaoRepositorio.js";
import { criarPrismaTokenAcaoRepositorio } from "../../src/contextos/identidade/infraestrutura/PrismaTokenAcaoRepositorio.js";
import { Usuario } from "../../src/contextos/identidade/dominio/Usuario.js";
import { Sessao } from "../../src/contextos/identidade/dominio/Sessao.js";
import { TokenAcao } from "../../src/contextos/identidade/dominio/TokenAcao.js";
import { Email } from "../../src/contextos/identidade/dominio/Email.js";
import { Nome } from "../../src/contextos/identidade/dominio/Nome.js";
import { EmailJaCadastrado } from "../../src/contextos/identidade/dominio/erros.js";

/**
 * Integração com MySQL real (architecture §9.6). Roda só com DATABASE_URL apontando
 * para um banco de teste com as migrations aplicadas. Apaga os dados antes de cada teste.
 */
const URL_BANCO = process.env["DATABASE_URL"];
const AGORA = new Date("2026-06-01T12:00:00.000Z");
const UUID_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const UUID_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const SESSAO = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const executar = URL_BANCO?.includes("teste") ? describe : describe.skip;

executar("repositórios de identidade contra MySQL", () => {
  let banco: PrismaClient;

  beforeAll(() => {
    banco = new PrismaClient({ datasourceUrl: URL_BANCO ?? "" });
  });

  afterAll(async () => {
    await banco.$disconnect();
  });

  beforeEach(async () => {
    // Ordem respeita as chaves estrangeiras.
    await banco.refreshToken.deleteMany();
    await banco.sessao.deleteMany();
    await banco.tokenAcao.deleteMany();
    await banco.termoAceite.deleteMany();
    await banco.usuario.deleteMany();
  });

  function novoUsuario(uuid: string, email: string, googleSub: string | null = null) {
    return Usuario.novo({
      uuid,
      papel: "PERSONAL",
      nome: Nome.criar("Ana Souza"),
      email: Email.criar(email),
      senhaHash: googleSub ? null : "$2a$04$hashdetestehashdetestehashdetestehashdetest12",
      googleSub,
      criadoEm: AGORA,
    });
  }

  it("grava e busca usuário por e-mail, UUID e googleSub", async () => {
    const repo = criarPrismaUsuarioRepositorio(banco);
    await repo.salvar(novoUsuario(UUID_A, "ana@exemplo.com", "google-sub-1"));

    expect((await repo.buscarPorEmail("ana@exemplo.com"))?.uuid).toBe(UUID_A);
    expect((await repo.buscarPorUuid(UUID_A))?.email).toBe("ana@exemplo.com");
    expect((await repo.buscarPorGoogleSub("google-sub-1"))?.uuid).toBe(UUID_A);
    expect(await repo.buscarPorUuid(UUID_B)).toBeNull();
  });

  it("e-mail duplicado vira EmailJaCadastrado (índice único, RN-02.1)", async () => {
    const repo = criarPrismaUsuarioRepositorio(banco);
    await repo.salvar(novoUsuario(UUID_A, "ana@exemplo.com"));
    await expect(repo.salvar(novoUsuario(UUID_B, "ana@exemplo.com"))).rejects.toBeInstanceOf(EmailJaCadastrado);
  });

  it("registra os termos aceitos e ignora duplicatas", async () => {
    const repo = criarPrismaUsuarioRepositorio(banco);
    await repo.salvar(novoUsuario(UUID_A, "ana@exemplo.com"));
    const aceites = [{ tipo: "TERMOS_USO" as const, versao: "2026-01", aceitoEm: AGORA }];
    await repo.registrarTermos(UUID_A, aceites);
    await repo.registrarTermos(UUID_A, aceites);
    expect(await banco.termoAceite.count()).toBe(1);
  });

  it("refresh só é marcado como usado uma vez, mesmo com duas tentativas concorrentes", async () => {
    const usuarios = criarPrismaUsuarioRepositorio(banco);
    const sessoes = criarPrismaSessaoRepositorio(banco);
    await usuarios.salvar(novoUsuario(UUID_A, "ana@exemplo.com"));
    await sessoes.salvar(Sessao.nova({ uuid: SESSAO, usuarioUuid: UUID_A, userAgentResumo: null, ipHash: null, agora: AGORA }));
    await sessoes.criarRefresh(SESSAO, "hash-do-refresh", AGORA);

    const [primeiro, segundo] = await Promise.all([
      sessoes.marcarRefreshUsado("hash-do-refresh", AGORA),
      sessoes.marcarRefreshUsado("hash-do-refresh", AGORA),
    ]);
    expect([primeiro, segundo].sort()).toEqual([false, true]);
    expect((await sessoes.buscarRefresh("hash-do-refresh"))?.usado).toBe(true);
  });

  it("revogar todas as sessões do usuário preserva o motivo", async () => {
    const usuarios = criarPrismaUsuarioRepositorio(banco);
    const sessoes = criarPrismaSessaoRepositorio(banco);
    await usuarios.salvar(novoUsuario(UUID_A, "ana@exemplo.com"));
    await sessoes.salvar(Sessao.nova({ uuid: SESSAO, usuarioUuid: UUID_A, userAgentResumo: null, ipHash: null, agora: AGORA }));
    await sessoes.revogarTodasDoUsuario(UUID_A, "TROCA_SENHA", AGORA);
    const sessao = await sessoes.buscarPorUuid(SESSAO);
    expect(sessao?.revogada).toBe(true);
    expect(sessao?.paraDados().motivoRevogacao).toBe("TROCA_SENHA");
  });

  it("guarda e conta tokens de ação por tipo, incluindo o e-mail novo da troca", async () => {
    const usuarios = criarPrismaUsuarioRepositorio(banco);
    const tokens = criarPrismaTokenAcaoRepositorio(banco);
    await usuarios.salvar(novoUsuario(UUID_A, "ana@exemplo.com"));
    await tokens.salvar(
      TokenAcao.novo({ usuarioUuid: UUID_A, tipo: "CONFIRMAR_NOVO_EMAIL", tokenHash: "hash-troca", validadeMs: 3_600_000, agora: AGORA, emailNovo: "nova@exemplo.com" }),
    );
    const token = await tokens.buscarPorHash("hash-troca");
    expect(token?.tipo).toBe("CONFIRMAR_NOVO_EMAIL");
    expect(token?.emailNovo).toBe("nova@exemplo.com");
    expect(await tokens.contarCriadosDesde(UUID_A, "CONFIRMAR_NOVO_EMAIL", new Date(AGORA.getTime() - 1))).toBe(1);
  });
});
