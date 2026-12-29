import { passarinho } from "@/lib/passarinho";

/** Recado da cartela para o pote, que mora em outra parte da tela. */
export type Recado =
  | { tipo: "guardou"; id: string; valor: number; de: DOMRect }
  | { tipo: "tirou"; id: string }
  | { tipo: "festa" };

const NOME = "cofrinho:pote";
export const avisarPote = (r: Recado) => window.dispatchEvent(new CustomEvent(NOME, { detail: r }));
export function ouvirPote(f: (r: Recado) => void) {
  const ouvir = (e: Event) => f((e as CustomEvent<Recado>).detail);
  window.addEventListener(NOME, ouvir);
  return () => window.removeEventListener(NOME, ouvir);
}

/** O filhote sai da cartela, já na cor de quem guardou, faz um arco e cai no destino. */
export async function voar(de: DOMRect, para: DOMRect, valor: number, dono: number) {
  const raiz = document.querySelector(".ct")!, css = getComputedStyle(raiz);
  const fora = document.createElement("span");
  const ave = document.createElement("canvas");
  const lado = Math.round(de.width * Math.min(devicePixelRatio, 3));
  ave.width = ave.height = lado;
  const c = ave.getContext("2d")!;
  c.scale(lado / 220, lado / 220);
  c.translate(110, 116);
  passarinho(c, valor, css.getPropertyValue(`--cor${dono}`).trim(), css.getPropertyValue("--ct-papel-2").trim());
  fora.className = "cf-voo";
  fora.ariaHidden = "true";
  fora.append(ave);
  Object.assign(fora.style, { left: `${de.left}px`, top: `${de.top}px`, width: `${de.width}px`, height: `${de.width}px` });
  raiz.append(fora);
  const dx = para.left + para.width / 2 - (de.left + de.width / 2);
  const dy = para.top - (de.top + de.height / 2);
  const pico = Math.max(Math.min(0, dy) - 56, 24 - de.top);
  const duration = Math.min(720, 440 + Math.abs(dy) * 0.35);
  fora.animate([{ transform: "none" }, { transform: `translateX(${dx}px)` }], { duration, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "forwards" });
  await ave.animate(
    [
      { transform: "none", easing: "cubic-bezier(.23,1,.32,1)" },
      { transform: `translateY(${pico}px) scale(.8)`, offset: 0.66, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: `translateY(${dy}px) scale(.5)` },
    ],
    { duration, fill: "forwards" },
  ).finished.catch(() => {});
  fora.remove();
}
