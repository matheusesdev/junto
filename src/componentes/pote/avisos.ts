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

/** A bolinha sai da cartela, faz um arco e cai no destino. */
export async function voar(de: DOMRect, para: DOMRect, valor: number) {
  const fora = document.createElement("span");
  const bola = document.createElement("span");
  fora.className = "cf-voo";
  bola.className = "cf-bola cheia";
  bola.textContent = String(valor);
  fora.ariaHidden = "true";
  fora.append(bola);
  Object.assign(fora.style, { left: `${de.left}px`, top: `${de.top}px`, width: `${de.width}px`, height: `${de.height}px` });
  document.querySelector(".ct")!.append(fora);
  const dx = para.left + para.width / 2 - (de.left + de.width / 2);
  const dy = para.top - (de.top + de.height / 2);
  const pico = Math.max(Math.min(0, dy) - 56, 24 - de.top);
  const duration = Math.min(720, 440 + Math.abs(dy) * 0.35);
  fora.animate([{ transform: "none" }, { transform: `translateX(${dx}px)` }], { duration, easing: "cubic-bezier(.45,.05,.55,.95)", fill: "forwards" });
  await bola.animate(
    [
      { transform: "none", easing: "cubic-bezier(.23,1,.32,1)" },
      { transform: `translateY(${pico}px) scale(.8)`, offset: 0.66, easing: "cubic-bezier(.5,0,.9,.6)" },
      { transform: `translateY(${dy}px) scale(.5)` },
    ],
    { duration, fill: "forwards" },
  ).finished.catch(() => {});
  fora.remove();
}
