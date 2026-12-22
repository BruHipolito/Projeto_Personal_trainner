import { useState } from "react";
import { Botao } from "../componentes/base/Botao";
import { Campo } from "../componentes/base/Campo";
import { Chip } from "../componentes/base/Chip";
import { Segmento } from "../componentes/base/Segmento";
import { Checkbox } from "../componentes/base/Checkbox";
import { Toggle } from "../componentes/base/Toggle";
import { PilulaStatus, type StatusPilula } from "../componentes/base/PilulaStatus";
import { Modal } from "../componentes/base/Modal";
import { BottomSheet } from "../componentes/base/BottomSheet";
import { useToast } from "../componentes/base/Toast";
import { Icone } from "../componentes/base/Icone";
import { CampoCodigo } from "../componentes/base/CampoCodigo";
import { DiaSemana } from "../componentes/base/DiaSemana";
import iconeAlunos from "../../../specs/design/assets/icons/alunos.svg?url";
import iconeCalendario from "../../../specs/design/assets/icons/calendario.svg?url";
import iconeCodigo from "../../../specs/design/assets/icons/codigo.svg?url";
import iconeDor from "../../../specs/design/assets/icons/dor.svg?url";
import iconeDumbbell from "../../../specs/design/assets/icons/dumbbell.svg?url";
import iconeProgresso from "../../../specs/design/assets/icons/progresso.svg?url";
import iconeQuestionario from "../../../specs/design/assets/icons/questionario.svg?url";
import iconeSubstituir from "../../../specs/design/assets/icons/substituir.svg?url";
import iconeTimer from "../../../specs/design/assets/icons/timer.svg?url";
import logo from "../../../specs/design/assets/logo/elofit-lockup-transparente.svg?url";

const ICONES = [
  ["Alunos", iconeAlunos],
  ["Calendário", iconeCalendario],
  ["Código", iconeCodigo],
  ["Dor", iconeDor],
  ["Halter", iconeDumbbell],
  ["Progresso", iconeProgresso],
  ["Questionário", iconeQuestionario],
  ["Substituir", iconeSubstituir],
  ["Timer", iconeTimer],
] as const;

const STATUS: StatusPilula[] = ["respondido", "publicado", "pendente", "rascunho", "alterado-hoje"];
const DIAS = [
  { valor: "3", rotulo: "3 dias" },
  { valor: "4", rotulo: "4 dias" },
  { valor: "5", rotulo: "5 dias" },
] as const;

/** Catálogo de componentes base, para comparar com a página do Figma (roadmap Fase 0). */
export function Catalogo() {
  const [modalAberto, setModalAberto] = useState(false);
  const [folhaAberta, setFolhaAberta] = useState(false);
  const [chipMarcado, setChipMarcado] = useState(true);
  const [dias, setDias] = useState<(typeof DIAS)[number]["valor"]>("4");
  const [ligado, setLigado] = useState(true);
  const [marcado, setMarcado] = useState(false);
  const [codigo, setCodigo] = useState("");
  const [diaMarcado, setDiaMarcado] = useState(true);
  const toast = useToast();

  return (
    <main className="catalogo">
      <header className="catalogo__cabecalho">
        <img src={logo} alt="EloFit" height={40} />
        <h1>Catálogo de componentes</h1>
      </header>

      <section aria-labelledby="sec-botoes">
        <h2 id="sec-botoes">Botões</h2>
        <div className="catalogo__linha">
          <Botao tipo="primario">Primário</Botao>
          <Botao tipo="secundario">Secundário</Botao>
          <Botao tipo="escuro">Escuro</Botao>
          <Botao tipo="alerta">Relatar dor</Botao>
          <Botao tipo="primario" disabled>Desabilitado</Botao>
          <Botao tipo="primario" carregando>Carregando</Botao>
        </div>
        <div className="catalogo__fundo-escuro">
          <Botao tipo="contorno-claro">Contorno claro</Botao>
        </div>
      </section>

      <section aria-labelledby="sec-campos">
        <h2 id="sec-campos">Campos</h2>
        <Campo rotulo="Nome" ajuda="Como você quer ser chamado" />
        <Campo rotulo="Código do personal" placeholder="XXXX-XXXX" erro="Código inválido" />
        <CampoCodigo rotulo="Código de vínculo" valor={codigo} onMudar={setCodigo} />
        <Campo rotulo="Observação" multilinha placeholder="Escreva aqui" />
      </section>

      <section aria-labelledby="sec-selecoes">
        <h2 id="sec-selecoes">Seleções</h2>
        <div className="catalogo__linha">
          <Chip marcado={chipMarcado} onAlternar={setChipMarcado}>Hipertrofia</Chip>
          <Chip marcado={!chipMarcado} onAlternar={(v) => setChipMarcado(!v)}>Emagrecimento</Chip>
        </div>
        <Segmento rotulo="Dias por semana" opcoes={DIAS} valor={dias} onMudar={setDias} />
        <div className="catalogo__linha">
          <DiaSemana rotulo="Ter" marcado={diaMarcado} onAlternar={setDiaMarcado} />
        <Checkbox rotulo="Aceito receber lembretes" checked={marcado} onChange={(e) => setMarcado(e.target.checked)} />
          <Toggle rotulo="Mostrar substituições" ligado={ligado} onAlternar={setLigado} />
        </div>
      </section>

      <section aria-labelledby="sec-status">
        <h2 id="sec-status">Pílulas de status</h2>
        <div className="catalogo__linha">
          {STATUS.map((s) => <PilulaStatus key={s} status={s} />)}
        </div>
      </section>

      <section aria-labelledby="sec-feedback">
        <h2 id="sec-feedback">Feedback</h2>
        <div className="catalogo__linha">
          <Botao tipo="secundario" onClick={() => toast.mostrar("Treino salvo")}>Mostrar toast</Botao>
          <Botao tipo="secundario" onClick={() => toast.mostrar("Não foi possível salvar", "erro")}>Toast de erro</Botao>
          <Botao tipo="escuro" onClick={() => setModalAberto(true)}>Abrir modal</Botao>
          <Botao tipo="escuro" onClick={() => setFolhaAberta(true)}>Abrir bottom sheet</Botao>
        </div>
      </section>

      <section aria-labelledby="sec-icones">
        <h2 id="sec-icones">Ícones</h2>
        <ul className="catalogo__icones">
          {ICONES.map(([nome, src]) => (
            <li key={nome}>
              <Icone src={src} />
              <span>{nome}</span>
            </li>
          ))}
        </ul>
      </section>

      <Modal
        aberto={modalAberto}
        titulo="Excluir treino?"
        onFechar={() => setModalAberto(false)}
        acoes={
          <>
            <Botao tipo="alerta" onClick={() => setModalAberto(false)}>Excluir</Botao>
            <Botao tipo="secundario" onClick={() => setModalAberto(false)}>Cancelar</Botao>
          </>
        }
      >
        <p>Esta ação não pode ser desfeita.</p>
      </Modal>

      <BottomSheet aberto={folhaAberta} titulo="Opções" onFechar={() => setFolhaAberta(false)}>
        <p>Conteúdo da folha.</p>
      </BottomSheet>
    </main>
  );
}
