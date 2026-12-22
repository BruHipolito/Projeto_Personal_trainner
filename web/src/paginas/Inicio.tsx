import { Link } from "react-router";

/** Placeholder até as telas reais (Fase 1 em diante). */
export function Inicio() {
  return (
    <main className="pagina-provisoria">
      <h1>EloFit</h1>
      <p>Em construção.</p>
      <Link to="/catalogo">Ver catálogo de componentes</Link>
    </main>
  );
}
