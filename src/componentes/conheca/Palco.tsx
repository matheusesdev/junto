"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { CENAS, fundoEm, poseEm } from "@/lib/palco";
import type { Palco as Cena } from "./palco";

/** A janela fica parada enquanto as cenas passam: cada altura de tela rolada é uma cena, e os aparelhos em 3D acompanham.
 * O texto mora na parte parada e anda só pelo `--p`, já suavizado. Se ele rolasse junto com a página, os dois movimentos brigariam e ele pularia. */
export function Palco({ children }: { children: ReactNode }) {
  const calmo = useReducedMotion() ?? false;
  const area = useRef<HTMLElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const [estado, setEstado] = useState<"" | "is-pronto" | "is-sem-3d">("");

  useEffect(() => {
    let vivo = true, limpar = () => {}, cena: Cena | null = null;
    const andou = (p: number) => {
      const e = area.current?.style;
      e?.setProperty("--p", p.toFixed(4));
      e?.setProperty("--fundo", fundoEm(p));
      e?.setProperty("--foco", `${50 + poseEm(p > 4.7 ? "note" : "cel", p, false)[0] * 14}%`);
    };
    const rolar = () => {
      const r = area.current!.getBoundingClientRect(), p = (-r.top / r.height) * CENAS;
      if (cena) cena.irPara(p); else andou(calmo ? Math.round(p) : p); // sem o 3D ainda, o texto já acompanha
    };
    addEventListener("scroll", rolar, { passive: true });
    rolar();
    const abrir = async () => {
      const { criarPalco } = await import("./palco");
      if (!vivo || !tela.current) return;
      const c = await criarPalco(tela.current, calmo, andou);
      if (!vivo || !area.current) return c.destruir();
      cena = c;
      const tamanho = new ResizeObserver(() => { c.redimensionar(); rolar(); });
      const perto = new IntersectionObserver(([e]) => c.mostrar(e.isIntersecting));
      tamanho.observe(tela.current!);
      perto.observe(area.current);
      rolar();
      setEstado("is-pronto");
      limpar = () => { tamanho.disconnect(); perto.disconnect(); c.destruir(); };
    };
    // O 3D só carrega quando o palco está chegando.
    const olheiro = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olheiro.disconnect();
      abrir().catch(() => vivo && setEstado("is-sem-3d")); // sem 3D, cada cena mostra a sua tela parada
    }, { rootMargin: "120%" });
    olheiro.observe(area.current!);
    return () => { vivo = false; removeEventListener("scroll", rolar); olheiro.disconnect(); limpar(); };
  }, [calmo]);

  return (
    <section className={`cv-palco ${estado}`} ref={area} aria-label="O Juntô por dentro">
      <div className="cv-palco-fixo">
        <canvas ref={tela} aria-hidden />
        <div className="cv-cenas">{children}</div>
      </div>
    </section>
  );
}
