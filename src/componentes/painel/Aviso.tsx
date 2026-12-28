"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";

export const avisar = (texto: string) => window.dispatchEvent(new CustomEvent("pn-aviso", { detail: texto }));

/** Mora na moldura, para sobreviver à troca de mensagem. */
export function Aviso() {
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    let relogio: ReturnType<typeof setTimeout>;
    const ouvir = (e: Event) => {
      setAviso((e as CustomEvent<string>).detail);
      clearTimeout(relogio);
      relogio = setTimeout(() => setAviso(null), 5000);
    };
    window.addEventListener("pn-aviso", ouvir);
    return () => { clearTimeout(relogio); window.removeEventListener("pn-aviso", ouvir); };
  }, []);
  return <p role="status" className={aviso ? "pn-aviso" : "ct-oculto"}>{aviso && <><Check aria-hidden />{aviso}</>}</p>;
}
