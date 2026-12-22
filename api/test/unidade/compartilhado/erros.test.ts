import { describe, expect, it } from "vitest";
import { ErroAcesso, ErroAplicacao, ErroDominio, ErroInfraestrutura, ErroValidacao } from "../../../src/compartilhado/dominio/erros/erros.js";

describe("hierarquia de erros", () => {
  it("ErroDominio usa 422 por padrão e aceita outro status", () => {
    expect(new ErroDominio("VINCULO.CODIGO_INVALIDO", "Código inválido.").status).toBe(422);
    expect(new ErroDominio("X.Y", "msg", 400).status).toBe(400);
  });

  it("ErroAplicacao usa 409 por padrão", () => {
    expect(new ErroAplicacao("IDENTIDADE.EMAIL_EM_USO", "Já existe.").status).toBe(409);
  });

  it("ErroInfraestrutura usa 500 por padrão", () => {
    expect(new ErroInfraestrutura("BANCO.INDISPONIVEL", "Falha.").status).toBe(500);
  });

  it("ErroValidacao informa só os nomes dos campos", () => {
    const erro = new ErroValidacao(["body.email", "body.senha"]);
    expect(erro.codigo).toBe("VALIDACAO.INVALIDA");
    expect(erro.status).toBe(422);
    expect(erro.campos).toEqual(["body.email", "body.senha"]);
  });

  it("ErroAcesso aceita 401, 403 e 404 (404 não revela existência)", () => {
    expect(new ErroAcesso("ACESSO.NEGADO", "Negado.", 404).status).toBe(404);
    expect(new ErroAcesso("AUTH.NAO", "Não.", 401).status).toBe(401);
  });

  it("guarda o nome da classe e o código estável", () => {
    const erro = new ErroDominio("ANAMNESE.VALOR_FORA_DA_FAIXA", "Fora da faixa.");
    expect(erro.name).toBe("ErroDominio");
    expect(erro.codigo).toBe("ANAMNESE.VALOR_FORA_DA_FAIXA");
  });
});
