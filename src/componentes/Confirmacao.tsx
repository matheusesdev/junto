"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Download } from "lucide-react";
import { useEffect, useState } from "react";

type Recado = { texto: string; tipo: "feito" | "baixando" };
const EVENTO = "junto:confirmar";

/** Mostra um aviso curto do que acabou de acontecer. Para quando o botão tocado some da tela. */
export function confirmar(texto: string, tipo: Recado["tipo"] = "feito") {
  // No passeio guiado, o próximo passo já é a resposta.
  if ("passeio" in document.documentElement.dataset) return;
  navigator.vibrate?.(12);
  dispatchEvent(new CustomEvent<Recado>(EVENTO, { detail: { texto, tipo } }));
}

export function Confirmacao() {
  const [aviso, setAviso] = useState<(Recado & { n: number }) | null>(null);
  const calmo = useReducedMotion();
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const chegou = (e: Event) => {
      const r = (e as CustomEvent<Recado>).detail;
      setAviso((a) => ({ ...r, n: (a?.n ?? 0) + 1 }));
      clearTimeout(t);
      t = setTimeout(() => setAviso(null), 2800);
    };
    // Baixar um arquivo não muda nada na tela: o aviso diz que o toque valeu.
    const baixou = (e: MouseEvent) => { if ((e.target as Element).closest?.("a[download]")) confirmar("Preparando o arquivo…", "baixando"); };
    addEventListener(EVENTO, chegou);
    document.addEventListener("click", baixou);
    return () => { clearTimeout(t); removeEventListener(EVENTO, chegou); document.removeEventListener("click", baixou); };
  }, []);
  return (
    <div className="cf-confirma" role="status">
      <AnimatePresence mode="popLayout">
        {aviso && (
          <motion.p key={aviso.n} initial={calmo ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: calmo ? 1 : 0.96 }} transition={{ type: "spring", duration: 0.4, bounce: 0.25 }}>
            <i aria-hidden>{aviso.tipo === "feito" ? <Check /> : <Download />}</i>{aviso.texto}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
