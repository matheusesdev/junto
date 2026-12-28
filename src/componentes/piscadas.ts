import { useEffect, type RefObject } from "react";

const CADA = 4200; // em média, de quanto em quanto tempo cada filhote pisca
const FECHA = [{ opacity: 1 }, { opacity: 1 }];
const DUAS = [{ opacity: 1 }, { opacity: 1, offset: 0.38 }, { opacity: 0, offset: 0.39 }, { opacity: 0, offset: 0.62 }, { opacity: 1, offset: 0.63 }, { opacity: 1 }];

/** Quanto esperar até a próxima piscada do ninho. Quanto mais filhotes à vista, mais cedo alguém pisca. `sorte`: de 0 a 1. */
export const espera = (quantos: number, sorte: number) => Math.max(90, (CADA / Math.max(1, quantos)) * (0.35 + 1.3 * sorte));

/** Os filhotes piscam um por vez, sorteados entre os que estão na tela. Um relógio só serve a cartela inteira. */
export function usePiscadas(ninho: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ninho.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const aVista = new Set<Element>();
    const olheiro = new IntersectionObserver((vistos) => { for (const v of vistos) if (v.isIntersecting) aVista.add(v.target); else aVista.delete(v.target); });
    for (const filho of el.children) olheiro.observe(filho);
    let relogio: ReturnType<typeof setTimeout>, ultimo: Element | undefined;
    const piscar = () => {
      const nascidos = [...aVista].filter((x) => x.matches(".cheia"));
      const outros = nascidos.length > 1 ? nascidos.filter((x) => x !== ultimo) : nascidos;
      const vez = outros[Math.floor(Math.random() * outros.length)];
      if (vez && !document.hidden) {
        const duas = Math.random() < 0.2;
        vez.animate(duas ? DUAS : FECHA, { duration: duas ? 380 : 150, pseudoElement: "::after" });
        ultimo = vez;
      }
      relogio = setTimeout(piscar, espera(nascidos.length, Math.random()));
    };
    relogio = setTimeout(piscar, 900);
    return () => { clearTimeout(relogio); olheiro.disconnect(); };
  }, [ninho]);
}
