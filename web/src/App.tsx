import { BrowserRouter, Route, Routes } from "react-router";
import { Catalogo } from "./paginas/Catalogo";
import { BoasVindas } from "./paginas/identidade/BoasVindas";
import { CadastroAluno } from "./paginas/identidade/CadastroAluno";
import { NaoEncontrada } from "./paginas/NaoEncontrada";
import { ProvedorToast } from "./componentes/base/Toast";

export function App() {
  return (
    <ProvedorToast>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<BoasVindas />} />
          <Route path="/aluno/cadastro" element={<CadastroAluno />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </ProvedorToast>
  );
}
