import request from "supertest";
import { describe, expect, it } from "vitest";
import { criarAppDeTeste } from "../apoio/identidadeMemoria.js";

const SENHA = "senha1234";
const EMAIL = "ana@exemplo.com";

function google(t: ReturnType<typeof criarAppDeTeste>, idToken: string, sub: string, email: string, emailVerificado = true, nome = "Ana Souza") {
  t.googleIdentidades.set(idToken, { sub, email, emailVerificado, nome });
  return idToken;
}

async function cadastroComSenha(t: ReturnType<typeof criarAppDeTeste>, email = EMAIL) {
  await request(t.app).post("/api/v1/auth/cadastro/personal").send({ nome: "Ana Souza", email, senha: SENHA, aceitouTermos: true }).expect(201);
  await request(t.app).post("/api/v1/auth/confirmar-email").send({ token: t.ultimoToken() }).expect(204);
}

async function entrarSenha(t: ReturnType<typeof criarAppDeTeste>, email: string, senha: string) {
  return request(t.app).post("/api/v1/auth/login").send({ email, senha });
}

describe("Login e cadastro com Google (UC-02 e UC-03 alternativos)", () => {
  it("entrar com Google sem conta vinculada responde 404 e orienta a criar conta", async () => {
    const t = criarAppDeTeste();
    const idToken = google(t, "tok-1", "sub-1", "ana@gmail.com");
    const res = await request(t.app).post("/api/v1/auth/google/entrar").send({ idToken });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("IDENTIDADE.CONTA_NAO_ENCONTRADA");
  });

  it("token Google inválido responde 401", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/google/entrar").send({ idToken: "lixo" });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe("IDENTIDADE.GOOGLE_INVALIDO");
  });

  it("cadastro com Google cria a conta confirmada, sem senha, e já abre a sessão", async () => {
    const t = criarAppDeTeste();
    const idToken = google(t, "tok-2", "sub-2", "ana@gmail.com");
    const res = await request(t.app).post("/api/v1/auth/google/cadastro/personal").send({ idToken, aceitouTermos: true });
    expect(res.status).toBe(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.papel).toBe("PERSONAL");

    const eu = await request(t.app).get("/api/v1/auth/eu").set("Authorization", `Bearer ${res.body.accessToken}`);
    expect(eu.body).toMatchObject({ emailConfirmado: true, temSenha: false, vinculadaAoGoogle: true, email: "ana@gmail.com" });

    // Depois, o mesmo Google entra direto
    const depois = await request(t.app).post("/api/v1/auth/google/entrar").send({ idToken: google(t, "tok-3", "sub-2", "ana@gmail.com") });
    expect(depois.status).toBe(200);
  });

  it("cadastro com Google exige o aceite dos termos (RN-02.7)", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/google/cadastro/aluno").send({ idToken: google(t, "tok-4", "sub-4", "bia@gmail.com"), aceitouTermos: false });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("IDENTIDADE.TERMOS_NAO_ACEITOS");
  });

  it("Google sem e-mail verificado é recusado (E-02.6)", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/google/cadastro/aluno").send({ idToken: google(t, "tok-5", "sub-5", "bia@gmail.com", false), aceitouTermos: true });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("IDENTIDADE.GOOGLE_EMAIL_NAO_VERIFICADO");
  });

  it("e-mail de conta com senha exige entrar com a senha antes de vincular o Google (RN-02.6)", async () => {
    const t = criarAppDeTeste();
    await cadastroComSenha(t);
    const res = await request(t.app).post("/api/v1/auth/google/cadastro/personal").send({ idToken: google(t, "tok-6", "sub-6", EMAIL), aceitouTermos: true });
    expect(res.status).toBe(409);
    expect(res.body.code).toBe("IDENTIDADE.VINCULAR_COM_SENHA");
  });
});

describe("Troca de e-mail (UC-17, RN-17.1 a RN-17.5)", () => {
  it("exige a senha atual e não aceita e-mail já usado, sem revelar a conta (E-17.2)", async () => {
    const t = criarAppDeTeste();
    await cadastroComSenha(t);
    const login = await entrarSenha(t, EMAIL, SENHA);
    const bearer = `Bearer ${login.body.accessToken}`;

    const semSenha = await request(t.app).post("/api/v1/auth/trocar-email").set("Authorization", bearer).send({ senhaAtual: "errada1234", novoEmail: "nova@exemplo.com" });
    expect(semSenha.status).toBe(422);
    expect(semSenha.body.code).toBe("IDENTIDADE.SENHA_ATUAL_INCORRETA");

    await request(t.app).post("/api/v1/auth/cadastro/aluno").send({ nome: "Bia", email: "bia@exemplo.com", senha: SENHA, aceitouTermos: true });
    const usado = await request(t.app).post("/api/v1/auth/trocar-email").set("Authorization", bearer).send({ senhaAtual: SENHA, novoEmail: "bia@exemplo.com" });
    expect(usado.status).toBe(422);
    expect(usado.body.code).toBe("IDENTIDADE.EMAIL_INDISPONIVEL");
  });

  it("o novo e-mail só vale após confirmação; o anterior recebe aviso (RN-17.3, RN-17.5)", async () => {
    const t = criarAppDeTeste();
    await cadastroComSenha(t);
    const login = await entrarSenha(t, EMAIL, SENHA);
    const bearer = `Bearer ${login.body.accessToken}`;

    const pedido = await request(t.app).post("/api/v1/auth/trocar-email").set("Authorization", bearer).send({ senhaAtual: SENHA, novoEmail: "Nova@Exemplo.com" });
    expect(pedido.status).toBe(202);
    expect(t.emails.at(-1)?.para).toBe("nova@exemplo.com");

    // Antes de confirmar, o e-mail antigo continua valendo
    expect((await entrarSenha(t, EMAIL, SENHA)).status).toBe(200);
    expect((await entrarSenha(t, "nova@exemplo.com", SENHA)).status).toBe(401);

    const token = t.ultimoToken();
    expect((await request(t.app).post("/api/v1/auth/confirmar-email").send({ token })).status).toBe(204);
    expect((await request(t.app).post("/api/v1/auth/confirmar-email").send({ token })).status).toBe(422);

    expect((await entrarSenha(t, "nova@exemplo.com", SENHA)).status).toBe(200);
    expect((await entrarSenha(t, EMAIL, SENHA)).status).toBe(401);
    expect(t.emails.some((m) => m.para === EMAIL && m.assunto.includes("alterado"))).toBe(true);
  });

  it("conta criada com Google não troca de e-mail (RN-17.4)", async () => {
    const t = criarAppDeTeste();
    const cadastro = await request(t.app).post("/api/v1/auth/google/cadastro/personal").send({ idToken: google(t, "tok-7", "sub-7", "ana@gmail.com"), aceitouTermos: true });
    const res = await request(t.app).post("/api/v1/auth/trocar-email").set("Authorization", `Bearer ${cadastro.body.accessToken}`).send({ senhaAtual: SENHA, novoEmail: "outro@exemplo.com" });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe("IDENTIDADE.EMAIL_FIXO_GOOGLE");
  });

  it("troca de e-mail exige sessão", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/trocar-email").send({ senhaAtual: SENHA, novoEmail: "x@exemplo.com" });
    expect(res.status).toBe(401);
  });
});

describe("Conta só Google define senha sem senha atual (RN-17.1, RN-14.3)", () => {
  it("define a senha e passa a entrar também por e-mail e senha", async () => {
    const t = criarAppDeTeste();
    const cadastro = await request(t.app).post("/api/v1/auth/google/cadastro/aluno").send({ idToken: google(t, "tok-8", "sub-8", "bia@gmail.com"), aceitouTermos: true });
    const bearer = `Bearer ${cadastro.body.accessToken}`;
    const res = await request(t.app).post("/api/v1/auth/trocar-senha").set("Authorization", bearer).send({ senhaAtual: "qualquer", novaSenha: "senha1234" });
    expect(res.status).toBe(204);
    expect((await entrarSenha(t, "bia@gmail.com", "senha1234")).status).toBe(200);
  });
});

describe("Origem e cookie do front", () => {
  it("logout sem a origem do front é recusado", async () => {
    const t = criarAppDeTeste();
    const res = await request(t.app).post("/api/v1/auth/logout").set("Origin", "https://atacante.exemplo");
    expect(res.status).toBe(403);
  });
});
