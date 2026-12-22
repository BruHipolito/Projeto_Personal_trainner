import { Link, useNavigate } from "react-router";
import heroAluno from "../../../../specs/design/assets/illustrations/hero-aluno.png?url";
import logo from "../../../../specs/design/assets/logo/elofit-lockup-fundo-escuro.svg?url";
import { Botao } from "../../componentes/base/Botao";

/** Tela 01 · Boas-vindas (UC-01). Escolha de perfil, sem criar nada (RN-01.1). */
export function BoasVindas() {
  const navegar = useNavigate();
  return (
    <main className="boas-vindas">
      <img className="boas-vindas__hero" src={heroAluno} alt="" />
      <div className="boas-vindas__degrade" aria-hidden="true" />
      <div className="boas-vindas__conteudo">
        <img className="boas-vindas__logo" src={logo} alt="EloFit" />
        <h1 className="boas-vindas__titulo">Seu personal e seu treino, conectados.</h1>
        <p className="boas-vindas__texto">
          Treino semanal no celular, exercícios marcados na hora e contato direto com quem acompanha você.
        </p>
        <div className="boas-vindas__acoes">
          <Botao tipo="primario" onClick={() => navegar("/aluno/cadastro")}>Sou aluno</Botao>
          <Botao tipo="contorno-claro" onClick={() => navegar("/personal")}>Sou personal trainer</Botao>
        </div>
        <p className="boas-vindas__rodape">
          Já tem conta?{" "}
          <Link to="/entrar" className="boas-vindas__entrar">Entrar</Link>
        </p>
      </div>
    </main>
  );
}
