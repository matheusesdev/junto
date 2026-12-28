import type { ReactNode } from "react";
import { TIPOS_DE_RELATO, type TipoDeRelato } from "@/lib/validar";

export const Tracos = ({ de, cheios }: { de: number; cheios: number }) => (
  <span className="pn-tracos" aria-hidden>{Array.from({ length: de }, (_, i) => <i key={i} className={i < cheios ? "is-cheio" : ""} />)}</span>
);
export const Tipo = ({ de }: { de: TipoDeRelato }) => <span className={`pn-selo is-${de}`}>{TIPOS_DE_RELATO[de]}</span>;
export const Topo = ({ titulo, sub, children }: { titulo: string; sub: string; children?: ReactNode }) => (
  <header className="pn-topo"><h1>{titulo}</h1><p>{sub}</p>{children && <div>{children}</div>}</header>
);
export const Numero = ({ icone, nome, valor, un, children }: { icone: ReactNode; nome: string; valor: ReactNode; un?: string; children?: ReactNode }) => (
  <div><p>{icone}{nome}</p><div><b>{valor}</b>{un && <span>{un}</span>}<small>{children}</small></div></div>
);
