import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Botao } from "../../componentes/base/Botao";
import { Campo } from "../../componentes/base/Campo";
import { useToast } from "../../componentes/base/Toast";
import { entrarComGoogle, entrarComSenha } from "../../api/identidade";
import { mensagemDeErro, codigoDeErro } from "../../compartilhado/http/mensagensErro";
import { useAutenticacao } from "../../autenticacao/ContextoAutenticacao";
import { destinoDoPapel } from "../../componentes/protecao/RotaProtegida";
import { googleConfigurado, pedirIdTokenGoogle } from "../../autenticacao/google";

/** Login de aluno e personal (mesma tela, o papel vem da conta). Sem Figma: provisória. */
export function Entrar() {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const [codigo, setCodigo] = useState<string | undefined>();
  const [ocupado, setOcupado] = useState(false);
  const navegar = useNavigate();
  const toast = useToast();
  const { iniciarSessao } = useAutenticacao();

  function falhar(e: unknown) {
    setCodigo(codigoDeErro(e) ?? undefined);
    setErro(mensagemDeErro(e));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    setErro(undefined);
    setCodigo(undefined);
    if (!email.trim() || !senha) return setErro("Informe e-mail e senha.");
    setOcupado(true);
    try {
      const resposta = await entrarComSenha(email.trim(), senha);
      await iniciarSessao(resposta);
      navegar(destinoDoPapel(resposta.papel), { replace: true });
    } catch (e) {
      falhar(e);
    } finally {
      setOcupado(false);
    }
  }

  async function comGoogle() {
    if (!googleConfigurado()) return toast.mostrar("Entrar com Google estará disponível em breve.");
    try {
      await pedirIdTokenGoogle(async (idToken) => {
        setOcupado(true);
        try {
          const resposta = await entrarComGoogle(idToken);
          await iniciarSessao(resposta);
          navegar(destinoDoPapel(resposta.papel), { replace: true });
        } catch (e) {
          falhar(e);
        } finally {
          setOcupado(false);
        }
      });
    } catch {
      toast.mostrar("Não foi possível abrir o login Google. Tente de novo.", "erro");
    }
  }

  return (
    <main className="cadastro">
      <Link to="/" className="cadastro__voltar">← Voltar</Link>
      <h1 className="cadastro__titulo">Entrar</h1>
      <p className="cadastro__subtitulo">Use o e-mail e a senha da sua conta EloFit.</p>

      <form className="cadastro__formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Campo rotulo="Senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
        {erro && <span className="campo__erro" role="alert">{erro}</span>}
        {codigo === "IDENTIDADE.EMAIL_NAO_CONFIRMADO" && (
          <Link to="/reenviar-confirmacao" className="cadastro__voltar">Reenviar e-mail de confirmação</Link>
        )}
        <Botao type="submit" carregando={ocupado}>Entrar</Botao>
      </form>

      <Link to="/esqueci-senha" className="cadastro__voltar">Esqueci minha senha</Link>

      <div className="cadastro__separador" role="separator"><span /><small>ou</small><span /></div>
      <Botao tipo="secundario" onClick={comGoogle} disabled={ocupado}>Continuar com Google</Botao>

      <p className="cadastro__rodape">Ainda não tem conta? <Link to="/">Criar conta</Link></p>
    </main>
  );
}
