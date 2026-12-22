import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export type TipoToast = "sucesso" | "erro";
type Item = { id: number; mensagem: string; tipo: TipoToast };
type ContextoToast = { mostrar: (mensagem: string, tipo?: TipoToast) => void };

const Contexto = createContext<ContextoToast | null>(null);
const DURACAO_MS = 4000;

/** Toast de confirmação de salvamento (roadmap §1.5). */
export function ProvedorToast({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<Item[]>([]);
  const proximoId = useRef(1);

  const mostrar = useCallback((mensagem: string, tipo: TipoToast = "sucesso") => {
    const id = proximoId.current++;
    setItens((atuais) => [...atuais, { id, mensagem, tipo }]);
    setTimeout(() => setItens((atuais) => atuais.filter((item) => item.id !== id)), DURACAO_MS);
  }, []);

  const valor = useMemo(() => ({ mostrar }), [mostrar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {itens.map((item) => (
          <div key={item.id} className={`toast${item.tipo === "erro" ? " toast--erro" : ""}`}>
            {item.mensagem}
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export function useToast(): ContextoToast {
  const valor = useContext(Contexto);
  if (!valor) throw new Error("useToast deve ser usado dentro de ProvedorToast");
  return valor;
}
