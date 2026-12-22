import { BrowserRouter, Route, Routes } from "react-router";
import { Catalogo } from "./paginas/Catalogo";
import { Inicio } from "./paginas/Inicio";
import { NaoEncontrada } from "./paginas/NaoEncontrada";
import { ProvedorToast } from "./componentes/base/Toast";

export function App() {
  return (
    <ProvedorToast>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/catalogo" element={<Catalogo />} />
          <Route path="*" element={<NaoEncontrada />} />
        </Routes>
      </BrowserRouter>
    </ProvedorToast>
  );
}
