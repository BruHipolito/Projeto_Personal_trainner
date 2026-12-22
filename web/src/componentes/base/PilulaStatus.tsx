export type StatusPilula = "respondido" | "publicado" | "pendente" | "rascunho" | "alterado-hoje";

const ROTULOS: Record<StatusPilula, string> = {
  respondido: "Respondido",
  publicado: "Publicado",
  pendente: "Pendente",
  rascunho: "Rascunho",
  "alterado-hoje": "Alterado hoje",
};

export function PilulaStatus({ status }: { status: StatusPilula }) {
  return <span className={`pilula pilula--${status}`}>{ROTULOS[status]}</span>;
}
