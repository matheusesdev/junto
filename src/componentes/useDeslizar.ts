import { useEffect, useRef } from "react";
import { foiLonge, vizinha } from "@/lib/telas";

/** Onde o dedo para o lado já quer dizer outra coisa. */
const OUTRO_USO = "input, select, textarea, canvas, .cf-pote, .ct-trilho, [role=dialog]";

function podeComecar(alvo: Element, x: number): boolean {
  // Nas bordas, o próprio celular usa o gesto para voltar.
  if (x < 24 || x > innerWidth - 24) return false;
  if ("passeio" in document.documentElement.dataset || (window.visualViewport?.scale ?? 1) > 1.05) return false;
  if (alvo.closest(OUTRO_USO) || !alvo.closest(".cf-app") || document.querySelector("[role=dialog]") || getSelection()?.isCollapsed === false) return false;
  // Lista que rola para o lado fica com o gesto.
  for (let el: Element | null = alvo; el && !el.matches("main, .cf-app"); el = el.parentElement)
    if (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return false;
  return true;
}

/** Arrastar o dedo para o lado troca de tela, na ordem do menu. A tela acompanha o dedo; na ponta, ela resiste e volta. */
export function useDeslizar(caminho: string, ir: (para: string) => void) {
  const irAgora = useRef(ir);
  useEffect(() => { irAgora.current = ir; });
  useEffect(() => {
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let toque: { x: number; y: number; dx: number; v: number; em: number; lado: boolean } | null = null;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const tela = document.querySelector<HTMLElement>(".cf-app main");
    const mover = (x: number, opacidade: number, tempo: number) => {
      if (!tela || calmo) return;
      tela.style.transition = tempo ? `translate ${tempo}ms cubic-bezier(.23, 1, .32, 1), opacity ${tempo}ms` : "none";
      tela.style.translate = x ? `${x}px 0` : "";
      tela.style.opacity = opacidade < 1 ? String(opacidade) : "";
    };
    const largar = () => { if (toque?.lado) mover(0, 1, 260); toque = null; };
    const comecou = (e: TouchEvent) => {
      if (e.touches.length > 1) return largar();
      const { clientX: x, clientY: y, target } = e.touches[0];
      toque = target instanceof Element && podeComecar(target, x) ? { x, y, dx: 0, v: 0, em: e.timeStamp, lado: false } : null;
    };
    const moveu = (e: TouchEvent) => {
      if (!toque) return;
      const dx = e.touches[0].clientX - toque.x, dy = e.touches[0].clientY - toque.y;
      if (!toque.lado) {
        if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.4) { toque = null; return; } // está rolando a página
        toque.lado = true;
      }
      const tempo = e.timeStamp - toque.em;
      if (tempo > 0) toque.v = 0.6 * ((dx - toque.dx) / tempo) + 0.4 * toque.v;
      toque.dx = dx;
      toque.em = e.timeStamp;
      const tem = vizinha(caminho, dx);
      mover(dx * (tem ? 0.6 : 0.14), tem ? 1 - Math.min(0.5, Math.abs(dx) / innerWidth) : 1, 0);
    };
    const soltou = (e: TouchEvent) => {
      if (!toque?.lado) { toque = null; return; }
      const { dx, em } = toque;
      const v = e.timeStamp - em > 90 ? 0 : toque.v; // parou antes de soltar
      const para = vizinha(caminho, dx);
      if (!para || !foiLonge(dx, v, innerWidth)) return largar();
      toque = null;
      mover(Math.sign(dx) * innerWidth * 0.32, 0.3, 200);
      navigator.vibrate?.(8);
      irAgora.current(para);
      // Se a tela nova não vier (sem internet), a de agora volta ao lugar.
      espera = setTimeout(() => mover(0, 1, 260), 4000);
    };
    document.addEventListener("touchstart", comecou, { passive: true });
    document.addEventListener("touchmove", moveu, { passive: true });
    document.addEventListener("touchend", soltou, { passive: true });
    document.addEventListener("touchcancel", largar, { passive: true });
    return () => {
      clearTimeout(espera);
      document.removeEventListener("touchstart", comecou);
      document.removeEventListener("touchmove", moveu);
      document.removeEventListener("touchend", soltou);
      document.removeEventListener("touchcancel", largar);
    };
  }, [caminho]);
}
