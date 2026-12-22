import { Link } from "react-router";

export function NaoEncontrada() {
  return (
    <main className="pagina-provisoria">
      <h1>Página não encontrada</h1>
      <Link to="/">Voltar ao início</Link>
    </main>
  );
}
