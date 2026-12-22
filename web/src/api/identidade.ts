import { clienteApi } from "../compartilhado/http/clienteApi";

export type CadastroAlunoEntrada = {
  nome: string;
  email: string;
  senha: string;
  aceitouTermos: boolean;
};

export type CadastroAlunoResposta = { uuid: string; emailEnviado: boolean };

/** UC-05 sem código: cadastro do aluno. Contrato: POST /auth/cadastro/aluno. */
export function cadastrarAluno(entrada: CadastroAlunoEntrada): Promise<CadastroAlunoResposta> {
  return clienteApi.post<CadastroAlunoResposta>("/auth/cadastro/aluno", entrada, { semAutenticacao: true });
}
