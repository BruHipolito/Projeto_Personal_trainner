import { Link } from "react-router";

/** Telas provisórias até as Fases 2 e 3. Só confirmam que a sessão e o perfil estão certos. */
export function PainelPersonal() {
  return (
    <main className="cadastro">
      <h1 className="cadastro__titulo">Seu painel</h1>
      <p className="cadastro__subtitulo">Você ainda não tem alunos. Em breve você poderá compartilhar seu código para vincular alunos.</p>
      <Link to="/perfil" className="cadastro__voltar">Meu perfil</Link>
    </main>
  );
}

export function AreaAluno() {
  return (
    <main className="cadastro">
      <h1 className="cadastro__titulo">Seus treinos</h1>
      <p className="cadastro__subtitulo">Seus treinos aparecerão aqui quando seu personal liberar o primeiro.</p>
      <Link to="/perfil" className="cadastro__voltar">Meu perfil</Link>
    </main>
  );
}

export function EscolhaPersonal() {
  return (
    <main className="cadastro">
      <Link to="/" className="cadastro__voltar">← Voltar</Link>
      <h1 className="cadastro__titulo">Você é personal trainer</h1>
      <p className="cadastro__subtitulo">Crie sua conta para montar treinos e acompanhar seus alunos.</p>
      <Link to="/personal/cadastro" className="cadastro__voltar">Criar conta de personal</Link>
      <Link to="/entrar" className="cadastro__voltar">Já tenho conta</Link>
    </main>
  );
}
