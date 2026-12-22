import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Botao } from "../../componentes/base/Botao";
import { Campo } from "../../componentes/base/Campo";
import { Checkbox } from "../../componentes/base/Checkbox";
import { useToast } from "../../componentes/base/Toast";
import { cadastrarComGoogle, cadastrarConta, type Perfil } from "../../api/identidade";
import { mensagemDeErro, codigoDeErro } from "../../compartilhado/http/mensagensErro";
import { useAutenticacao } from "../../autenticacao/ContextoAutenticacao";
import { destinoDoPapel } from "../../componentes/protecao/RotaProtegida";
import { googleConfigurado, pedirIdTokenGoogle } from "../../autenticacao/google";
import { validarCadastro, type ErrosCadastro } from "./regrasCadastro";

const TEXTOS: Record<Perfil, { titulo: string; subtitulo: string }> = {
  aluno: {
    titulo: "Criar conta de aluno",
    subtitulo: "Preencha seus dados para começar a acompanhar seus treinos.",
  },
  personal: {
    titulo: "Criar conta de personal trainer",
    subtitulo: "Preencha seus dados para começar a montar treinos para seus alunos.",
  },
};

/** Tela 02 (aluno) e a equivalente do personal. Sem código de vínculo: ele é da Fase 2. */
export function CadastroConta({ perfil }: { perfil: Perfil }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [aceitou, setAceitou] = useState(false);
  const [erros, setErros] = useState<ErrosCadastro>({});
  const [ocupado, setOcupado] = useState(false);
  const [concluido, setConcluido] = useState<string | null>(null);
  const navegar = useNavigate();
  const toast = useToast();
  const { iniciarSessao } = useAutenticacao();

  function falhar(erro: unknown) {
    if (codigoDeErro(erro) === "IDENTIDADE.EMAIL_JA_CADASTRADO") {
      setErros({ email: mensagemDeErro(erro) });
      return;
    }
    if (codigoDeErro(erro) === "IDENTIDADE.VINCULAR_COM_SENHA") {
      setErros({ email: mensagemDeErro(erro) });
      return;
    }
    const mensagem = mensagemDeErro(erro);
    setErros({ geral: mensagem });
    toast.mostrar(mensagem, "erro");
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = validarCadastro({ nome, email, senha, aceitou });
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setOcupado(true);
    try {
      const resposta = await cadastrarConta(perfil, { nome: nome.trim(), email: email.trim(), senha, aceitouTermos: aceitou });
      setConcluido(resposta.emailEnviado ? email.trim() : "");
    } catch (erro) {
      falhar(erro);
    } finally {
      setOcupado(false);
    }
  }

  async function comGoogle() {
    if (!aceitou) {
      setErros({ termos: "Aceite os Termos de Uso e a Política de Privacidade para continuar." });
      return;
    }
    if (!googleConfigurado()) {
      toast.mostrar("Entrar com Google estará disponível em breve.");
      return;
    }
    try {
      await pedirIdTokenGoogle(async (idToken) => {
        setOcupado(true);
        try {
          const resposta = await cadastrarComGoogle(perfil, idToken, true);
          await iniciarSessao(resposta);
          navegar(destinoDoPapel(resposta.papel), { replace: true });
        } catch (erro) {
          falhar(erro);
        } finally {
          setOcupado(false);
        }
      });
    } catch {
      toast.mostrar("Não foi possível abrir o login Google. Tente de novo.", "erro");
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
        <Link to="/reenviar-confirmacao" className="cadastro__voltar">Não recebeu? Pedir novo e-mail</Link>
        <Botao tipo="secundario" onClick={() => navegar("/entrar")}>Ir para o login</Botao>
      </main>
    );
  }

  return (
    <main className="cadastro">
      <Link to="/" className="cadastro__voltar">← Voltar</Link>
      <h1 className="cadastro__titulo">{TEXTOS[perfil].titulo}</h1>
      <p className="cadastro__subtitulo">{TEXTOS[perfil].subtitulo}</p>

      <form className="cadastro__formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="Nome completo" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} placeholder="Ana Souza" />
        <Campo rotulo="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} erro={erros.email} placeholder="ana.souza@email.com" />
        <Campo rotulo="Senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} erro={erros.senha} ajuda="Mínimo 8 caracteres, com letras e números" />

        <Checkbox rotulo="Li e aceito os Termos de Uso e a Política de Privacidade" checked={aceitou} onChange={(e) => setAceitou(e.target.checked)} />
        {erros.termos && <span className="campo__erro" role="alert">{erros.termos}</span>}

        <Botao type="submit" carregando={ocupado}>Criar conta</Botao>
        {erros.geral && <span className="campo__erro" role="alert">{erros.geral}</span>}
      </form>

      <div className="cadastro__separador" role="separator">
        <span />
        <small>ou</small>
        <span />
      </div>

      <Botao tipo="secundario" onClick={comGoogle} disabled={ocupado}>Continuar com Google</Botao>

      <p className="cadastro__rodape">Ao continuar você concorda com os Termos de Uso e a Política de Privacidade.</p>
    </main>
  );
}
