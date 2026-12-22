import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { Botao } from "../../componentes/base/Botao";
import { Campo } from "../../componentes/base/Campo";
import { useToast } from "../../componentes/base/Toast";
import { trocarEmail, trocarSenha } from "../../api/identidade";
import { mensagemDeErro } from "../../compartilhado/http/mensagensErro";
import { useAutenticacao } from "../../autenticacao/ContextoAutenticacao";
import { pendenciasSenha } from "./regrasCadastro";

/** "Meu perfil" (trocar senha e e-mail, UC-13/UC-14). Sem Figma: provisória. */
export function Perfil() {
  const { estado, sair, recarregarUsuario } = useAutenticacao();
  const navegar = useNavigate();
  const toast = useToast();
  if (estado.status !== "autenticado") return null;
  const usuario = estado.usuario;

  return (
    <main className="cadastro">
      <h1 className="cadastro__titulo">Meu perfil</h1>
      <p className="cadastro__subtitulo">{usuario.nome} · {usuario.email}</p>
      {!usuario.emailConfirmado && <p className="cadastro__subtitulo">Seu e-mail ainda não foi confirmado.</p>}

      <FormSenha temSenha={usuario.temSenha} aoSalvar={async () => { await recarregarUsuario(); toast.mostrar("Senha atualizada."); }} />

      {usuario.vinculadaAoGoogle ? (
        <p className="cadastro__subtitulo">Sua conta usa login com Google, então o e-mail não pode ser trocado.</p>
      ) : (
        <FormEmail aoSalvar={() => toast.mostrar("Enviamos um link de confirmação para o novo e-mail.")} />
      )}

      <Botao tipo="secundario" onClick={async () => { await sair(); navegar("/entrar", { replace: true }); }}>Sair</Botao>
    </main>
  );
}

function FormSenha({ temSenha, aoSalvar }: { temSenha: boolean; aoSalvar: () => Promise<void> }) {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const pendencias = pendenciasSenha(nova);
    if (pendencias.length > 0) return setErro(`A senha precisa ter ${pendencias.join(", ")}.`);
    setOcupado(true);
    setErro(undefined);
    try {
      await trocarSenha(temSenha ? atual : "", nova);
      setAtual("");
      setNova("");
      await aoSalvar();
    } catch (err) {
      setErro(mensagemDeErro(err));
      toast.mostrar(mensagemDeErro(err), "erro");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="cadastro__formulario" onSubmit={enviar} noValidate>
      <h2>{temSenha ? "Trocar senha" : "Definir senha"}</h2>
      {temSenha && <Campo rotulo="Senha atual" type="password" autoComplete="current-password" value={atual} onChange={(e) => setAtual(e.target.value)} />}
      <Campo rotulo={temSenha ? "Nova senha" : "Senha"} type="password" autoComplete="new-password" value={nova} onChange={(e) => setNova(e.target.value)} erro={erro} ajuda="Mínimo 8 caracteres, com letras e números" />
      <Botao type="submit" carregando={ocupado}>Salvar senha</Botao>
    </form>
  );
}

function FormEmail({ aoSalvar }: { aoSalvar: () => void }) {
  const [senhaAtual, setSenhaAtual] = useState("");
  const [novoEmail, setNovoEmail] = useState("");
  const [erro, setErro] = useState<string | undefined>();
  const [ocupado, setOcupado] = useState(false);
  const toast = useToast();

  async function enviar(e: FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setErro(undefined);
    try {
      await trocarEmail(senhaAtual, novoEmail.trim());
      setSenhaAtual("");
      setNovoEmail("");
      aoSalvar();
    } catch (err) {
      setErro(mensagemDeErro(err));
      toast.mostrar(mensagemDeErro(err), "erro");
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="cadastro__formulario" onSubmit={enviar} noValidate>
      <h2>Trocar e-mail</h2>
      <Campo rotulo="Novo e-mail" type="email" autoComplete="email" value={novoEmail} onChange={(e) => setNovoEmail(e.target.value)} erro={erro} />
      <Campo rotulo="Senha atual" type="password" autoComplete="current-password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)} />
      <Botao type="submit" carregando={ocupado}>Trocar e-mail</Botao>
    </form>
  );
}
