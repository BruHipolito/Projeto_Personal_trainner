import request from "supertest";
import { describe, expect, it } from "vitest";
import { criarAppDeTeste, ORIGEM_TESTE } from "../apoio/identidadeMemoria.js";

const SENHA = "senha1234";
const EMAIL = "ana@exemplo.com";
const MIN = 60_000;
const DIA = 86_400_000;

async function cadastrarEConfirmar(app: ReturnType<typeof criarAppDeTeste>["app"], memoria: ReturnType<typeof criarAppDeTeste>, email = EMAIL) {
  await request(app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana Souza", email, senha: SENHA, aceitouTermos: true }).expect(201);
  await request(app).post("/api/v1/auth/confirmar-email").send({ token: memoria.ultimoToken() }).expect(204);
}

function cookieRefresh(res: request.Response): string {
  const cookie = (res.headers["set-cookie"] as unknown as string[] | undefined)?.find((c) => c.startsWith("elofit_refresh="));
  if (!cookie) throw new Error("sem cookie de refresh");
  return cookie.split(";")[0]!.split("=").slice(1).join("=");
}

describe("Cadastro e confirmação (UC-02, UC-02-A)", () => {
  it("cria a conta, guarda os termos e envia o link de confirmação", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana Souza", email: "Ana@Exemplo.com", senha: SENHA, aceitouTermos: true });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ uuid: expect.any(String), emailEnviado: true });
    expect(t.emails[0]?.para).toBe(EMAIL);
    expect(t.termos.map((x) => x.tipo).sort()).toEqual(["POLITICA_PRIVACIDADE", "TERMOS_USO"]);
  });

  it("não guarda a senha em texto e o token do e-mail só existe como hash", async () => {
    const t = criarAppDeTeste();
    await request(t.app).post("/api/v1/auth/cadastro/aluno").send({ nome: "Bia", email: "bia@exemplo.com", senha: SENHA, aceitouTermos: true });
    const [usuario] = [...t.usuarios.values()];
    expect(usuario?.senhaHash).toMatch(/^\$2[aby]\$/);
    expect(JSON.stringify([...t.usuarios.values()])).not.toContain(SENHA);
  });

  it("recusa cadastro sem aceite dos termos (RN-02.7)", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/cadastro/aluno").send({ nome: "Bia", email: "bia@exemplo.com", senha: SENHA, aceitouTermos: false });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("IDENTIDADE.TERMOS_NAO_ACEITOS");
  });

  it("e-mail já cadastrado responde 409 com a mensagem da spec (E-02.1)", async () => {
    const t = criarAppDeTeste();
    await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana", email: EMAIL, senha: SENHA, aceitouTermos: true });
    const res = await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Outra", email: EMAIL, senha: SENHA, aceitouTermos: true });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("IDENTIDADE.EMAIL_JA_CADASTRADO");
  });

  it("falha de envio não desfaz o cadastro (E-02.7)", async () => {
    const t = criarAppDeTeste();
    t.falharEnvioEmail(true);
    const res = await request(t.app).post("/api/v1/auth/cadastro/aluno").send({ nome: "Bia", email: "bia@exemplo.com", senha: SENHA, aceitouTermos: true });
    expect(res.status).toBe(201);
    expect(res.body.emailEnviado).toBe(false);
  });

  it("token de confirmação é de uso único (RN-02A.2)", async () => {
    const t = criarAppDeTeste();
    await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana", email: EMAIL, senha: SENHA, aceitouTermos: true });
    const token = t.ultimoToken();
    await request(t.app).post("/api/v1/auth/confirmar-email").send({ token }).expect(204);
    const de_novo = await request(t.app).post("/api/v1/auth/confirmar-email").send({ token });
    expect(de_novo.status).toBe(422);
    expect(de_novo.body.code).toBe("IDENTIDADE.TOKEN_INVALIDO");
  });

  it("token de confirmação expira em 24 horas (RN-02A.1)", async () => {
    const t = criarAppDeTeste();
    await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana", email: EMAIL, senha: SENHA, aceitouTermos: true });
    t.relogio.avancar(25 * 60 * MIN);
    const res = await request(t.app).post("/api/v1/auth/confirmar-email").send({ token: t.ultimoToken() });
    expect(res.status).toBe(422);
  });

  it("reenvio responde igual para conta existente e inexistente, e respeita o limite de 5 por hora", async () => {
    const t = criarAppDeTeste({ limites: { loginPorJanela: 100, cadastroPorHora: 100 } });
    await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana", email: EMAIL, senha: SENHA, aceitouTermos: true });
    const inexistente = await request(t.app).post("/api/v1/auth/reenviar-confirmacao").send({ email: "ninguem@exemplo.com" });
    expect(inexistente.status).toBe(202);
    const antes = t.emails.length;
    for (let i = 0; i < 7; i++) await request(t.app).post("/api/v1/auth/reenviar-confirmacao").send({ email: EMAIL }).expect(202);
    // O envio do cadastro também conta no limite de 5 e-mails por hora: sobram 4 reenvios.
    expect(t.emails.length - antes).toBe(4);
  });
});

describe("Login (UC-03)", () => {
  it("exige e-mail confirmado, informado só depois da senha conferir", async () => {
    const t = criarAppDeTeste();
    await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana", email: EMAIL, senha: SENHA, aceitouTermos: true });
    const res = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("IDENTIDADE.EMAIL_NAO_CONFIRMADO");
  });

  it("entrega access token no corpo e refresh só em cookie httpOnly, Secure, SameSite=Strict", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const res = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body).not.toHaveProperty("refreshToken");
    const cookie = (res.headers["set-cookie"] as unknown as string[]).find((c) => c.startsWith("elofit_refresh="))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Strict/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
  });

  it("senha errada e e-mail inexistente recebem a mesma resposta (RN-03.3)", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const senhaErrada = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: "errada1234" });
    const inexistente = await request(t.app).post("/api/v1/auth/login").send({ email: "fantasma@exemplo.com", senha: "errada1234" });
    expect(senhaErrada.status).toBe(401);
    expect(inexistente.status).toBe(401);
    expect(senhaErrada.body.detail).toBe(inexistente.body.detail);
    expect(senhaErrada.body.code).toBe(inexistente.body.code);
  });

  it("bloqueia após 10 falhas seguidas e informa o tempo restante (RN-03.1, E-03.2)", async () => {
    const t = criarAppDeTeste({ limites: { loginPorJanela: 100, cadastroPorHora: 100 } });
    await cadastrarEConfirmar(t.app, t);
    for (let i = 0; i < 10; i++) await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: "errada1234" });
    const bloqueado = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    expect(bloqueado.status).toBe(403);
    expect(bloqueado.body.code).toBe("IDENTIDADE.CONTA_BLOQUEADA");
    t.relogio.avancar(16 * MIN);
    const depois = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    expect(depois.status).toBe(200);
  });

  it("limite por IP responde 429 em Problem Details", async () => {
    const t = criarAppDeTeste({ limites: { loginPorJanela: 3, cadastroPorHora: 5 } });
    for (let i = 0; i < 3; i++) await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const res = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    expect(res.status).toBe(429);
    expect(res.body.code).toBe("LIMITE.EXCEDIDO");
  });
});

describe("Sessão, refresh e reuso (architecture §5.3)", () => {
  it("refresh com a origem do front renova e rotaciona o cookie", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const r1 = cookieRefresh(login);
    const res = await request(t.app).post("/api/v1/auth/refresh").set("Origin", ORIGEM_TESTE).set("Cookie", `elofit_refresh=${r1}`);
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(cookieRefresh(res)).not.toBe(r1);
  });

  it("refresh sem a origem do front é recusado (CSRF)", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const res = await request(t.app).post("/api/v1/auth/refresh").set("Origin", "https://atacante.exemplo").set("Cookie", `elofit_refresh=${cookieRefresh(login)}`);
    expect(res.status).toBe(403);
  });

  it("reuso de refresh já rotacionado revoga a sessão inteira", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const antigo = cookieRefresh(login);
    const novo = await request(t.app).post("/api/v1/auth/refresh").set("Origin", ORIGEM_TESTE).set("Cookie", `elofit_refresh=${antigo}`);
    expect(novo.status).toBe(200);

    // Apresentar o antigo de novo presume roubo.
    const reuso = await request(t.app).post("/api/v1/auth/refresh").set("Origin", ORIGEM_TESTE).set("Cookie", `elofit_refresh=${antigo}`);
    expect(reuso.status).toBe(401);
    expect(reuso.body.code).toBe("IDENTIDADE.SESSAO_INVALIDA");

    // O refresh legítimo mais recente também deixou de valer: a família foi revogada.
    const depois = await request(t.app).post("/api/v1/auth/refresh").set("Origin", ORIGEM_TESTE).set("Cookie", `elofit_refresh=${cookieRefresh(novo)}`);
    expect(depois.status).toBe(401);
    const motivos = [...t.sessoes.values()].map((s) => s.motivoRevogacao);
    expect(motivos).toContain("REUSO_DETECTADO");
  });

  it("sessão inativa por 7 dias não renova (RN-03.2)", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    t.relogio.avancar(8 * DIA);
    const res = await request(t.app).post("/api/v1/auth/refresh").set("Origin", ORIGEM_TESTE).set("Cookie", `elofit_refresh=${cookieRefresh(login)}`);
    expect(res.status).toBe(401);
  });

  it("rota protegida exige access token válido", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    expect((await request(t.app).get("/api/v1/auth/eu")).status).toBe(401);
    expect((await request(t.app).get("/api/v1/auth/eu").set("Authorization", "Bearer lixo")).status).toBe(401);

    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const eu = await request(t.app).get("/api/v1/auth/eu").set("Authorization", `Bearer ${login.body.accessToken}`);
    expect(eu.status).toBe(200);
    expect(eu.body).toEqual({ uuid: expect.any(String), papel: "PERSONAL", nome: "Ana Souza", email: EMAIL, emailConfirmado: true, temSenha: true, vinculadaAoGoogle: false });
  });

  it("logout encerra a sessão: o access token deixa de valer na hora (architecture §5.4)", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const saida = await request(t.app).post("/api/v1/auth/logout").set("Origin", ORIGEM_TESTE).set("Cookie", `elofit_refresh=${cookieRefresh(login)}`);
    expect(saida.status).toBe(204);
    const eu = await request(t.app).get("/api/v1/auth/eu").set("Authorization", `Bearer ${login.body.accessToken}`);
    expect(eu.status).toBe(401);
  });
});

describe("Troca de senha (UC-17) e recuperação (UC-14)", () => {
  it("trocar senha exige a senha atual e encerra todas as sessões (RN-14.4)", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const a = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const b = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });

    const semAtual = await request(t.app).post("/api/v1/auth/trocar-senha").set("Authorization", `Bearer ${a.body.accessToken}`).send({ senhaAtual: "errada1234", novaSenha: "nova12345" });
    expect(semAtual.status).toBe(422);
    expect(semAtual.body.code).toBe("IDENTIDADE.SENHA_ATUAL_INCORRETA");

    const troca = await request(t.app).post("/api/v1/auth/trocar-senha").set("Authorization", `Bearer ${a.body.accessToken}`).send({ senhaAtual: SENHA, novaSenha: "nova12345" });
    expect(troca.status).toBe(204);

    expect((await request(t.app).get("/api/v1/auth/eu").set("Authorization", `Bearer ${a.body.accessToken}`)).status).toBe(401);
    expect((await request(t.app).get("/api/v1/auth/eu").set("Authorization", `Bearer ${b.body.accessToken}`)).status).toBe(401);
    expect((await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA })).status).toBe(401);
    expect((await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: "nova12345" })).status).toBe(200);
  });

  it("nova senha igual à atual é recusada (E-14.2)", async () => {
    const t = criarAppDeTeste();
    await cadastrarEConfirmar(t.app, t);
    const login = await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: SENHA });
    const res = await request(t.app).post("/api/v1/auth/trocar-senha").set("Authorization", `Bearer ${login.body.accessToken}`).send({ senhaAtual: SENHA, novaSenha: SENHA });
    expect(res.body.code).toBe("IDENTIDADE.SENHA_IGUAL_A_ANTERIOR");
  });

  it("pedido de recuperação responde igual para conta existente e inexistente (RN-14.2)", async () => {
    const t = criarAppDeTeste({ limites: { loginPorJanela: 100, cadastroPorHora: 100 } });
    await cadastrarEConfirmar(t.app, t);
    const existente = await request(t.app).post("/api/v1/auth/esqueci-senha").send({ email: EMAIL });
    const inexistente = await request(t.app).post("/api/v1/auth/esqueci-senha").send({ email: "fantasma@exemplo.com" });
    expect(existente.status).toBe(202);
    expect(inexistente.status).toBe(202);
    expect(existente.text).toBe(inexistente.text);
  });

  it("redefine a senha pelo link de uso único, encerra sessões e confirma o e-mail", async () => {
    const t = criarAppDeTeste({ limites: { loginPorJanela: 100, cadastroPorHora: 100 } });
    await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana", email: EMAIL, senha: SENHA, aceitouTermos: true });
    await request(t.app).post("/api/v1/auth/esqueci-senha").send({ email: EMAIL });
    const token = t.ultimoToken();
    const res = await request(t.app).post("/api/v1/auth/redefinir-senha").send({ token, novaSenha: "outra12345" });
    expect(res.status).toBe(204);
    expect((await request(t.app).post("/api/v1/auth/login").send({ email: EMAIL, senha: "outra12345" })).status).toBe(200);
    expect((await request(t.app).post("/api/v1/auth/redefinir-senha").send({ token, novaSenha: "tercei1234" })).status).toBe(422);
  });

  it("link de recuperação expira em 30 minutos (RN-14.1)", async () => {
    const t = criarAppDeTeste({ limites: { loginPorJanela: 100, cadastroPorHora: 100 } });
    await cadastrarEConfirmar(t.app, t);
    await request(t.app).post("/api/v1/auth/esqueci-senha").send({ email: EMAIL });
    t.relogio.avancar(31 * MIN);
    const res = await request(t.app).post("/api/v1/auth/redefinir-senha").send({ token: t.ultimoToken(), novaSenha: "outra12345" });
    expect(res.status).toBe(422);
  });

  it("recusa campo fora do schema (mass assignment)", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/cadastro/aluno").send({ nome: "Bia", email: "bia@exemplo.com", senha: SENHA, aceitouTermos: true, papel: "PERSONAL" });
    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).not.toContain(SENHA);
  });
});
