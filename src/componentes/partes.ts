/** No computador, Nós dois mostra uma parte por vez. No celular todas aparecem, e o CSS ignora o que está aberto. */
const ABERTA = "data-aberta";
export const TROCOU = "cf-parte";

/** Abre a parte onde está o elemento. Devolve o nome dela, ou nulo se não houver. */
export function abrirParte(el: Element | null, animar = false): string | null {
  const nova = el?.closest<HTMLElement>(".cf-parte");
  if (!nova) return null;
  const todas = [...document.querySelectorAll<HTMLElement>(".cf-parte")];
  const antes = todas.findIndex((p) => p.hasAttribute(ABERTA)), agora = todas.indexOf(nova);
  if (antes !== agora) {
    todas.forEach((p) => p.toggleAttribute(ABERTA, p === nova));
    // Entra pelo lado em que fica no menu: de baixo se está mais abaixo, de cima se está mais acima.
    if (animar && matchMedia("(min-width: 1080px)").matches) {
      const y = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : agora > antes ? 28 : -28;
      nova.animate([{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: "none" }], { duration: 340, easing: "cubic-bezier(.16, 1, .3, 1)" });
    }
    dispatchEvent(new CustomEvent(TROCOU, { detail: nova.dataset.parte }));
  }
  return nova.dataset.parte!;
}
