import type { ReactNode } from "react";

/** O template nasce de novo a cada tela do menu: é o que faz a entrada tocar. A busca automática de números não o recria. */
export default function Cena({ children }: { children: ReactNode }) {
  return <div className="pn-cena">{children}</div>;
}
