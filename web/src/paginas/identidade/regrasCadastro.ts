/** Mesma política do back-end (RN-02.2). O servidor continua sendo a fonte da verdade. */
export function pendenciasSenha(senha: string): string[] {
  const pendencias: string[] = [];
  if (senha.length < 8) pendencias.push("mínimo 8 caracteres");
  if (!/[A-Za-z]/.test(senha)) pendencias.push("uma letra");
  if (!/[0-9]/.test(senha)) pendencias.push("um número");
  return pendencias;
}

export type ErrosCadastro = Partial<Record<"nome" | "email" | "senha" | "termos" | "geral", string | undefined>>;

export function validarCadastro(campos: { nome: string; email: string; senha: string; aceitou: boolean }): ErrosCadastro {
  const erros: ErrosCadastro = {};
  const nome = campos.nome.trim();
  if (nome.length < 2 || nome.length > 100) erros.nome = "O nome deve ter entre 2 e 100 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campos.email.trim())) erros.email = "Informe um e-mail válido.";
  const pendencias = pendenciasSenha(campos.senha);
  if (pendencias.length > 0) erros.senha = `A senha precisa ter ${pendencias.join(", ")}.`;
  if (!campos.aceitou) erros.termos = "Aceite os Termos de Uso e a Política de Privacidade para continuar.";
  return erros;
}
