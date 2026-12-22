import { clienteApi } from "../compartilhado/http/clienteApi";

export type Papel = "PERSONAL" | "ALUNO";
export type Perfil = "personal" | "aluno";

export type UsuarioAtual = {
  uuid: string;
  papel: Papel;
  nome: string;
  email: string;
  emailConfirmado: boolean;
  temSenha: boolean;
  vinculadaAoGoogle: boolean;
};

export type RespostaSessao = { accessToken: string; accessExpiraEm: string; papel: Papel };

const SEM_AUTH = { semAutenticacao: true } as const;

export function cadastrarConta(perfil: Perfil, entrada: { nome: string; email: string; senha: string; aceitouTermos: boolean }) {
  return clienteApi.post<{ uuid: string; emailEnviado: boolean }>(`/auth/cadastro/${perfil}`, entrada, SEM_AUTH);
}

export function cadastrarComGoogle(perfil: Perfil, idToken: string, aceitouTermos: boolean) {
  return clienteApi.post<RespostaSessao>(`/auth/google/cadastro/${perfil}`, { idToken, aceitouTermos }, SEM_AUTH);
}

export function entrarComSenha(email: string, senha: string) {
  return clienteApi.post<RespostaSessao>("/auth/login", { email, senha }, SEM_AUTH);
}

export function entrarComGoogle(idToken: string) {
  return clienteApi.post<RespostaSessao>("/auth/google/entrar", { idToken }, SEM_AUTH);
}

export function confirmarEmail(token: string) {
  return clienteApi.post<void>("/auth/confirmar-email", { token }, SEM_AUTH);
}

export function reenviarConfirmacao(email: string) {
  return clienteApi.post<void>("/auth/reenviar-confirmacao", { email }, SEM_AUTH);
}

export function pedirRedefinicaoSenha(email: string) {
  return clienteApi.post<void>("/auth/esqueci-senha", { email }, SEM_AUTH);
}

export function redefinirSenha(token: string, novaSenha: string) {
  return clienteApi.post<void>("/auth/redefinir-senha", { token, novaSenha }, SEM_AUTH);
}

export function obterUsuarioAtual() {
  return clienteApi.get<UsuarioAtual>("/auth/eu");
}

export function trocarSenha(senhaAtual: string, novaSenha: string) {
  return clienteApi.post<void>("/auth/trocar-senha", { senhaAtual, novaSenha });
}

export function trocarEmail(senhaAtual: string, novoEmail: string) {
  return clienteApi.post<void>("/auth/trocar-email", { senhaAtual, novoEmail });
}

/** Encerra a sessão pelo cookie. Falha de rede não impede a saída local. */
export function encerrarSessao() {
  return clienteApi.post<void>("/auth/logout", undefined, SEM_AUTH);
}
