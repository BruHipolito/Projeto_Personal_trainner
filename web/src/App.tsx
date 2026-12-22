import { BrowserRouter, Route, Routes } from "react-router";
import { Catalogo } from "./paginas/Catalogo";
import { NaoEncontrada } from "./paginas/NaoEncontrada";
import { BoasVindas } from "./paginas/identidade/BoasVindas";
import { CadastroAluno } from "./paginas/identidade/CadastroAluno";
import { CadastroConta } from "./paginas/identidade/CadastroConta";
import { Entrar } from "./paginas/identidade/Entrar";
import { Perfil } from "./paginas/identidade/Perfil";
import { ConfirmarEmail, EsqueciSenha, RedefinirSenha, ReenviarConfirmacao } from "./paginas/identidade/Confirmacoes";
import { AreaAluno, EscolhaPersonal, PainelPersonal } from "./paginas/identidade/Areas";
import { ProvedorToast } from "./componentes/base/Toast";
import { ProvedorAutenticacao } from "./autenticacao/ContextoAutenticacao";
import { RotaProtegida } from "./componentes/protecao/RotaProtegida";

export function App() {
  return (
    <ProvedorToast>
      <ProvedorAutenticacao>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<BoasVindas />} />
            <Route path="/aluno/cadastro" element={<CadastroAluno />} />
            <Route path="/personal" element={<EscolhaPersonal />} />
            <Route path="/personal/cadastro" element={<CadastroConta perfil="personal" />} />
            <Route path="/entrar" element={<Entrar />} />
            <Route path="/confirmar-email" element={<ConfirmarEmail />} />
            <Route path="/reenviar-confirmacao" element={<ReenviarConfirmacao />} />
            <Route path="/esqueci-senha" element={<EsqueciSenha />} />
            <Route path="/redefinir-senha" element={<RedefinirSenha />} />
            <Route path="/perfil" element={<RotaProtegida><Perfil /></RotaProtegida>} />
            <Route path="/personal/painel" element={<RotaProtegida papel="PERSONAL"><PainelPersonal /></RotaProtegida>} />
            <Route path="/aluno" element={<RotaProtegida papel="ALUNO"><AreaAluno /></RotaProtegida>} />
            <Route path="/catalogo" element={<Catalogo />} />
            <Route path="*" element={<NaoEncontrada />} />
          </Routes>
        </BrowserRouter>
      </ProvedorAutenticacao>
    </ProvedorToast>
  );
}
