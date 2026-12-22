import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { Botao } from "../../componentes/base/Botao";
import { Campo } from "../../componentes/base/Campo";
import { useToast } from "../../componentes/base/Toast";
import { confirmarEmail, pedirRedefinicaoSenha, redefinirSenha, reenviarConfirmacao } from "../../api/identidade";
import { mensagemDeErro } from "../../compartilhado/http/mensagensErro";
import { pendenciasSenha } from "./regrasCadastro";

/** /confirmar-email?token=… Chama a API uma única vez (a guarda protege do StrictMode). */
export function ConfirmarEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [estado, setEstado] = useState<"confirmando" | "ok" | "erro">("confirmando");
  const [mensagem, setMensagem] = useState<string | undefined>();
  const chamou = useRef(false);

  useEffect(() => {
    if (chamou.current) return;
    chamou.current = true;
    if (!token) {
      setEstado("erro");
      setMensagem("Link inválido.");
      return;
    }
    confirmarEmail(token)
      .then(() => setEstado("ok"))
      .catch((e) => {
        setEstado("erro");
        setMensagem(mensagemDeErro(e));
      });
  }, [token]);

  return (
    <main className="cadastro">
      <h1 className="cadastro__titulo">{estado === "ok" ? "E-mail confirmado" : estado === "erro" ? "Não foi possível confirmar" : "Confirmando…"}</h1>
      {estado === "ok" && <p className="cadastro__subtitulo">Sua conta está ativa. Agora você pode entrar.</p>}
      {estado === "erro" && <p className="cadastro__subtitulo">{mensagem}</p>}
      {estado === "ok" && <Link to="/entrar" className="cadastro__voltar">Ir para o login</Link>}
      {estado === "erro" && <Link to="/reenviar-confirmacao" className="cadastro__voltar">Pedir um novo link</Link>}
    </main>
  );
}

/** Reenvio de confirmação. A resposta é igual exista ou não a conta (anti-enumeração). */
export function ReenviarConfirmacao() {
  const location = useLocation();
  const emailInicial = (location.state as { email?: string } | null)?.email ?? "";
  const [email, setEmail] = useState(emailInicial);
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      await reenviarConfirmacao(email.trim());
      setEnviado(true);
    } catch (err) {
      toast.mostrar(mensagemDeErro(err), "erro");
    } finally {
      setOcupado(false);
    }
  }

  if (enviado) {
    return (
      <main className="cadastro">
        <h1 className="cadastro__titulo">Verifique seu e-mail</h1>
        <p className="cadastro__subtitulo">Se houver uma conta pendente com este e-mail, enviamos um novo link.</p>
        <Link to="/entrar" className="cadastro__voltar">Voltar ao login</Link>
      </main>
    );
  }

  return (
    <main className="cadastro">
      <h1 className="cadastro__titulo">Reenviar confirmação</h1>
      <p className="cadastro__subtitulo">Informe o e-mail da sua conta para receber um novo link.</p>
      <form className="cadastro__formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Botao type="submit" carregando={ocupado}>Reenviar</Botao>
      </form>
    </main>
  );
}

export function EsqueciSenha() {
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    try {
      await pedirRedefinicaoSenha(email.trim());
      setEnviado(true);
    } catch (err) {
      toast.mostrar(mensagemDeErro(err), "erro");
    } finally {
      setOcupado(false);
    }
  }

  if (enviado) {
    return (
      <main className="cadastro">
        <h1 className="cadastro__titulo">Verifique seu e-mail</h1>
        <p className="cadastro__subtitulo">Se houver uma conta com este e-mail, enviamos um link para redefinir a senha. Ele vale por 30 minutos.</p>
        <Link to="/entrar" className="cadastro__voltar">Voltar ao login</Link>
      </main>
    );
  }

  return (
    <main className="cadastro">
      <Link to="/entrar" className="cadastro__voltar">← Voltar</Link>
      <h1 className="cadastro__titulo">Esqueci minha senha</h1>
      <form className="cadastro__formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Botao type="submit" carregando={ocupado}>Enviar link</Botao>
      </form>
    </main>
  );
}

/** /redefinir-senha?token=… Ao concluir, volta ao login. */
export function RedefinirSenha() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [nova, setNova] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const [ocupado, setOcupado] = useState(false);
  const navegar = useNavigate();
  const toast = useToast();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const pendencias = pendenciasSenha(nova);
    if (pendencias.length > 0) return setErro(`A senha precisa ter ${pendencias.join(", ")}.`);
    setOcupado(true);
    try {
      await redefinirSenha(token, nova);
      toast.mostrar("Senha redefinida. Entre com a nova senha.");
      navegar("/entrar", { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="cadastro">
      <h1 className="cadastro__titulo">Criar nova senha</h1>
      <form className="cadastro__formulario" onSubmit={enviar} noValidate>
        <Campo rotulo="Nova senha" type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} erro={erro} ajuda="Mínimo 8 caracteres, com letras e números" />
        <Botao type="submit" carregando={ocupado} disabled={!token}>Salvar nova senha</Botao>
      </form>
    </main>
  );
}
