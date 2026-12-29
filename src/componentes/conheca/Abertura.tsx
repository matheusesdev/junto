"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, type ReactNode } from "react";

/** A abertura responde ao mouse e à rolagem: a luz segue o cursor, a mão balança, e a palavra gigante corre mais devagar que o celular. */
export function Abertura({ children }: { children: ReactNode }) {
  const calmo = useReducedMotion() ?? false;
  const area = useRef<HTMLElement>(null);
  useEffect(() => {
    if (calmo) return;
    const el = area.current!;
    const alvo = { x: 0, y: 0, r: 0 }, a = { x: 0, y: 0, r: 0 };
    let quadro = 0;
    const passo = () => {
      quadro = 0;
      let anda = false;
      for (const k of ["x", "y", "r"] as const) {
        a[k] += (alvo[k] - a[k]) * (k === "r" ? 0.22 : 0.08);
        if (Math.abs(alvo[k] - a[k]) > 0.001) anda = true; else a[k] = alvo[k];
        el.style.setProperty(`--${k}`, a[k].toFixed(4));
      }
      if (anda) quadro = requestAnimationFrame(passo);
    };
    const acorda = () => { quadro ||= requestAnimationFrame(passo); };
    const mouse = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; alvo.x = (e.clientX / innerWidth) * 2 - 1; alvo.y = (e.clientY / innerHeight) * 2 - 1; acorda(); };
    const rola = () => { alvo.r = Math.min(1, Math.max(0, scrollY / el.offsetHeight)); acorda(); };
    addEventListener("pointermove", mouse, { passive: true });
    addEventListener("scroll", rola, { passive: true });
    rola();
    return () => { cancelAnimationFrame(quadro); removeEventListener("pointermove", mouse); removeEventListener("scroll", rola); };
  }, [calmo]);
  return <section className="cv-abertura" ref={area}>{children}</section>;
}
