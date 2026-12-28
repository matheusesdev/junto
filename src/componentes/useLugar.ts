import { useEffect, useRef, type RefObject } from "react";
import { colocar, espaco, rolar } from "@/lib/lugar";
import type { Passo } from "@/lib/roteiro";

const MARGEM = 12, RAIO = 22;
/** O celular e o computador têm peças diferentes para a mesma coisa: vale a primeira que aparece. */
export const naTela = (seletor: string) => [...document.querySelectorAll(seletor)].find((e) => e.checkVisibility()) ?? null;

/** O mínimo do alvo que precisa aparecer; se não sobrar isso, o balão rola por dentro. */
const MINIMO = 84;

/** Põe a luz e o balão do passeio no lugar e confere de novo a cada quadro.
 * A tela muda sozinha o tempo todo (barra do navegador, teclado, foto que carrega, par que guarda), e uma medida só, feita no começo, envelhece. */
export function useLugar(luz: RefObject<HTMLDivElement | null>, balao: RefObject<HTMLDivElement | null>, passo: Passo | null) {
  const cheia = useRef({ largura: 0, altura: 0 });
  useEffect(() => {
    const raiz = document.documentElement, vv = window.visualViewport;
    const l = luz.current, b = balao.current;
    if (!passo || !l || !b) {
      // Entre um passo e outro: tudo escuro, sem iluminar o que passar por ali.
      if (l) l.style.width = l.style.height = "0px";
      return;
    }
    const toque = matchMedia("(pointer: coarse)").matches;
    let quadro = 0, antes = "", tela = "", mudouEm = 0, curto = false, chegando = true;
    let marcado: Element | null = null;
    l.dataset.indo = "sim"; // desliza até o alvo novo; depois acompanha sem atraso
    const chegou = setTimeout(() => { delete l.dataset.indo; }, 340);

    function arrumar() {
      quadro = requestAnimationFrame(arrumar);
      const agora = performance.now();
      const zoom = (vv?.scale ?? 1) > 1.05; // com a tela ampliada pela pessoa, vale a página inteira
      const acima = zoom ? 0 : vv?.offsetTop ?? 0, altura = zoom ? innerHeight : vv?.height ?? innerHeight;

      // O teclado do celular cobre a página sem avisar: percebe-se pela altura que some.
      if (cheia.current.largura !== innerWidth) cheia.current = { largura: innerWidth, altura: 0 };
      cheia.current.altura = Math.max(cheia.current.altura, innerHeight, altura);
      const campo = document.activeElement?.matches("input:not([type=range], [type=checkbox])") ?? false;
      const digita = toque && !zoom && campo && cheia.current.altura - altura > 140;
      if (digita !== "digitando" in raiz.dataset) { if (digita) raiz.dataset.digitando = "sim"; else delete raiz.dataset.digitando; }

      const el = passo!.alvo ? naTela(passo!.alvo) : null;
      if (el !== marcado) { marcado?.removeAttribute("data-alvo"); if (passo!.mexe) el?.setAttribute("data-alvo", ""); marcado = el; }
      const medida = `${innerWidth} ${altura} ${acima}`;
      if (medida !== tela) { mudouEm = tela ? agora : 0; tela = medida; curto = false; }
      b!.toggleAttribute("data-tira", digita || curto || (altura < 480 && el !== null));

      const borda = getComputedStyle(l!.parentElement!);
      const topo = acima + Math.max(MARGEM, digita ? 0 : parseFloat(borda.paddingTop)), base = acima + altura - Math.max(MARGEM, digita ? 0 : parseFloat(borda.paddingBottom));
      const folga = passo!.justo === "altura" ? -4 : passo!.justo ? 0 : 8, lado = passo!.justo === true ? 0 : 8;
      b!.style.maxHeight = "";
      const teto = base - topo - (el ? MINIMO : 0);
      const aperta = b!.offsetHeight > teto;
      b!.toggleAttribute("data-aperta", aperta);
      if (aperta) b!.style.maxHeight = `${teto}px`;
      // O alvo não cabe inteiro com o balão completo: o balão fica compacto, até a tela mudar.
      if (el && !digita && !curto && el.getBoundingClientRect().height > espaco({ topo, base, balao: b!.offsetHeight, folga })) { curto = true; b!.toggleAttribute("data-tira", true); }
      const hb = b!.offsetHeight, lb = b!.offsetWidth;

      // Enquanto a tela ainda se ajusta (teclado subindo), só acompanha; rola quando ela para.
      const quieta = agora - mudouEm > 140 || !mudouEm;

      let novo: string, y: number, meio = innerWidth / 2;
      if (!el) {
        y = topo + (base - topo - hb) / 2;
        novo = `${meio} ${y} 0 0 0`;
        l!.style.width = l!.style.height = "0px";
      } else {
        let r = el.getBoundingClientRect();
        const conta = () => ({ topo, base, balao: hb, folga, alvo: { topo: r.top, altura: r.height } });
        // Nunca pedir rolagem além do começo ou do fim: o Safari do iPhone diz que rolou, não rola, e as medidas passam a mentir.
        const fim = Math.max(0, raiz.scrollHeight - Math.max(raiz.clientHeight, innerHeight));
        const falta = quieta ? Math.min(Math.max(rolar(conta(), chegando), Math.min(0, -scrollY)), Math.max(0, fim - scrollY)) : 0;
        chegando = false;
        if (Math.abs(falta) > 1) { scrollBy({ top: falta, behavior: "instant" }); r = el.getBoundingClientRect(); }
        // Só dá para arrastar a página quando o alvo não cabe inteiro.
        const preso = r.height <= espaco(conta()) + 1 ? "preso" : "solto";
        if (raiz.dataset.passeio !== preso) raiz.dataset.passeio = preso;
        const { luz: [de, ate], balao: yb } = colocar(conta());
        const esq = Math.max(4, r.left - lado), dir = Math.min(innerWidth - 4, r.right + lado);
        y = yb;
        meio = (esq + dir) / 2;
        novo = `${esq} ${de} ${dir - esq} ${ate - de} ${y}`;
        if (novo !== antes) {
          l!.style.left = `${esq}px`; l!.style.top = `${de}px`; l!.style.width = `${dir - esq}px`; l!.style.height = `${ate - de}px`;
          l!.style.borderRadius = passo!.justo === true ? getComputedStyle(el).borderTopLeftRadius : `${RAIO}px`;
        }
      }
      novo += ` ${lb}`;
      if (novo === antes) return;
      antes = novo;
      const x = Math.min(Math.max(MARGEM, meio - lb / 2), innerWidth - MARGEM - lb);
      b!.style.left = `${x}px`;
      b!.style.top = `${y}px`;
      b!.style.setProperty("--seta", `${Math.min(Math.max(26, meio - x), lb - 26)}px`);
      b!.toggleAttribute("data-sem-seta", !el);
      b!.style.visibility = "visible";
    }
    arrumar();
    return () => { cancelAnimationFrame(quadro); clearTimeout(chegou); marcado?.removeAttribute("data-alvo"); };
  }, [luz, balao, passo]);
}
