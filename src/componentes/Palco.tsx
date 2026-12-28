"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ORDEM } from "@/lib/telas";

/** Troca de tela: entra pelo lado em que a aba fica no menu. */
export function Palco({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const [vista, setVista] = useState({ caminho, lado: "" });
  const antes = useRef(caminho);
  const voltou = useRef(false);
  if (vista.caminho !== caminho)
    setVista({ caminho, lado: ORDEM.indexOf(caminho) > ORDEM.indexOf(vista.caminho) ? " vem-da-direita" : " vem-da-esquerda" });

  useEffect(() => {
    const voltar = () => { voltou.current = true; };
    addEventListener("popstate", voltar);
    return () => removeEventListener("popstate", voltar);
  }, []);
  // No computador o começo da tela não é a primeira peça do `main`, e o Next pararia no meio. No voltar, quem decide é o navegador.
  useLayoutEffect(() => {
    if (antes.current === caminho) return;
    antes.current = caminho;
    if (!voltou.current && !location.hash && matchMedia("(min-width: 1080px)").matches) scrollTo({ top: 0, behavior: "instant" });
    voltou.current = false;
  }, [caminho]);
  return <main key={caminho} data-tela={caminho} className={`ct-meio${vista.lado}`}>{children}</main>;
}
