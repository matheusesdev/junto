"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Palavra } from "@/componentes/Marca";

/** Sem moldura: some quando a pessoa desce, volta quando ela sobe, e troca de cor conforme a parte da página que está embaixo. */
export function Topo() {
  const topo = useRef<HTMLElement>(null);
  const [longe, setLonge] = useState(false);
  const [some, setSome] = useState(false);
  const [fundo, setFundo] = useState({ cor: "", claro: false });

  useEffect(() => {
    let antes = scrollY, quadro = 0;
    const partes = [...document.querySelectorAll<HTMLElement>(".cv > main > section, .cv > footer")];
    const olhar = () => {
      quadro = 0;
      const y = scrollY, d = y - antes;
      setLonge(y > 24);
      if (y < 24) setSome(false);
      else if (Math.abs(d) > 4) setSome(d > 0 && !topo.current!.contains(document.activeElement));
      antes = y;
      const parte = partes.find((e) => e.getBoundingClientRect().bottom > 36) ?? partes[0];
      const cor = getComputedStyle(parte.querySelector(".cv-palco-fixo") ?? parte).backgroundColor;
      const [r, g, b] = (cor.match(/[\d.]+/g) ?? [0, 0, 0]).map(Number);
      setFundo((f) => (f.cor === cor ? f : { cor, claro: r * 0.3 + g * 0.59 + b * 0.11 > 150 }));
    };
    const rolar = () => { quadro ||= requestAnimationFrame(olhar); };
    addEventListener("scroll", rolar, { passive: true });
    olhar();
    return () => { cancelAnimationFrame(quadro); removeEventListener("scroll", rolar); };
  }, []);

  return (
    <header ref={topo} onFocus={() => setSome(false)} className={`cv-topo${longe ? " is-longe" : ""}${some ? " is-fora" : ""}${fundo.claro ? " is-claro" : ""}`} style={{ "--veu": fundo.cor } as CSSProperties}>
      <Palavra />
      <nav aria-label="Conta">
        <a href="/entrar">Entrar</a>
        <a href="/criar-conta"><span>Criar conta</span></a>
      </nav>
    </header>
  );
}
