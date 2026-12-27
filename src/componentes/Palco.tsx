"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";

const ORDEM = ["/", "/minha-meta", "/nos-dois", "/nos-dois/cartela", "/ranking", "/trofeus"];

/** Troca de tela: entra pelo lado em que a aba fica no menu. */
export function Palco({ children }: { children: ReactNode }) {
  const caminho = usePathname();
  const [vista, setVista] = useState({ caminho, lado: "" });
  if (vista.caminho !== caminho)
    setVista({ caminho, lado: ORDEM.indexOf(caminho) > ORDEM.indexOf(vista.caminho) ? " vem-da-direita" : " vem-da-esquerda" });
  return <main key={caminho} className={`ct-meio${vista.lado}`}>{children}</main>;
}
