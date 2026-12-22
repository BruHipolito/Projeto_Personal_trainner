import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Botao } from "../../componentes/base/Botao";
import { Campo } from "../../componentes/base/Campo";
import { Checkbox } from "../../componentes/base/Checkbox";
import { useToast } from "../../componentes/base/Toast";
import { cadastrarAluno } from "../../api/identidade";
import { ErroHttp } from "../../compartilhado/http/clienteHttp";
import { mensagemDeErro } from "../../compartilhado/http/mensagensErro";

type Erros = Partial<Record<"nome" | "email" | "senha" | "termos" | "geral", string>>;

/** Mesma política do back-end (RN-02.2). O servidor continua sendo a fonte da verdade. */
export function pendenciasSenha(senha: string): string[] {
  const pendencias: string[] = [];
  if (senha.length < 8) pendencias.push("mínimo 8 caracteres");
  if (!/[A-Za-z]/.test(senha)) pendencias.push("uma letra");
  if (!/[0-9]/.test(senha)) pendencias.push("um número");
  return pendencias;
}

export function validarCadastro(campos: { nome: string; email: string; senha: string; aceitou: boolean }): Erros {
  const erros: Erros = {};
  const nome = campos.nome.trim();
  if (nome.length < 2 || nome.length > 100) erros.nome = "O nome deve ter entre 2 e 100 caracteres.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campos.email.trim())) erros.email = "Informe um e-mail válido.";
  const pendencias = pendenciasSenha(campos.senha);
  if (pendencias.length > 0) erros.senha = `A senha precisa ter ${pendencias.join(", ")}.`;
  if (!campos.aceitou) erros.termos = "Aceite os Termos de Uso e a Política de Privacidade para continuar.";
  return erros;
}

/** Tela 02 · Criar conta de aluno (UC-02 sem código de vínculo, que é da Fase 2). */
export function CadastroAluno() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [aceitou, setAceitou] = useState(false);
  const [erros, setErros] = useState<Erros>({});
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState<string | null>(null);
  const navegar = useNavigate();
  const toast = useToast();

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = validarCadastro({ nome, email, senha, aceitou });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setEnviando(true);
    try {
      const resposta = await cadastrarAluno({ nome: nome.trim(), email: email.trim(), senha, aceitouTermos: aceitou });
      setConcluido(resposta.emailEnviado ? email.trim() : "");
    } catch (erro) {
      if (erro instanceof ErroHttp && erro.codigo === "IDENTIDADE.EMAIL_JA_CADASTRADO") {
        setErros({ email: "Já existe uma conta com este e-mail. Deseja entrar?" });
      } else {
        const mensagem = mensagemDeErro(erro);
        setErros({ geral: mensagem });
        toast.mostrar(mensagem, "erro");
      }
    } finally {
      setEnviando(false);
    }
  }

  if (concluido !== null) {
    return (
      <main className="cadastro">
        <h1 className="cadastro__titulo">Confirme seu e-mail</h1>
        <p className="cadastro__subtitulo">
          {concluido
            ? `Enviamos um link para ${concluido}. Ele vale por 24 horas.`
            : "Sua conta foi criada, mas não conseguimos enviar o e-mail de confirmação agora. Peça um novo mais tarde."}
        </p>
        <Botao tipo="secundario" onClick={() => navegar("/")}>Voltar ao início</Botao>
      </main>
    );
  }

  return (
    <main className="cadastro">
      <Link to="/" className="cadastro__voltar">← Voltar</Link>
      <h1 className="cadastro__titulo">Criar conta de aluno</h1>
      <p className="cadastro__subtitulo">Preencha seus dados para começar a acompanhar seus treinos.</p>

      <form className="cadastro__formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="Nome completo" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} placeholder="Ana Souza" />
        <Campo rotulo="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} placeholder="ana.souza@email.com" />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          erro={erros.senha}
          ajuda="Mínimo 8 caracteres, com letras e números"
        />

        <Checkbox
          rotulo="Li e aceito os Termos de Uso e a Política de Privacidade"
          checked={aceitou}
          onChange={(e) => setAceitou(e.target.checked)}
        />
        {erros.termos && <span className="campo__erro" role="alert">{erros.termos}</span>}

        <Botao type="submit" carregando={enviando}>Criar conta</Botao>
        {erros.geral && <span className="campo__erro" role="alert">{erros.geral}</span>}
      </form>

      <div className="cadastro__separador" role="separator">
        <span />
        <small>ou</small>
        <span />
      </div>

      <Botao
        tipo="secundario"
        onClick={() => toast.mostrar("Entrar com Google estará disponível em breve.")}
      >
        Continuar com Google
      </Botao>

      <p className="cadastro__rodape">
        Ao continuar você concorda com os Termos de Uso e a Política de Privacidade.
      </p>
    </main>
  );
}
