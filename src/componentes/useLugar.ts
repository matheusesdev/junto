import { useEffect, type RefObject } from "react";
import { colocar, espaco, rolar } from "@/lib/lugar";
import type { Passo } from "@/lib/roteiro";

const MARGEM = 12, RAIO = 22;
/** O celular e o computador têm peças diferentes para a mesma coisa: vale a primeira que aparece. */
export const naTela = (seletor: string) => [...document.querySelectorAll(seletor)].find((e) => e.checkVisibility()) ?? null;

/** O mínimo do alvo que precisa aparecer; se não sobrar isso, o balão rola por dentro. */
const MINIMO = 84;

/** Quantas vezes a correção pode ir e voltar antes de desistir. */
const VAIVEM = 3;

/** Põe a luz e o balão do passeio no lugar e confere de novo a cada quadro.
 * A tela muda sozinha o tempo todo (barra do navegador, teclado, foto que carrega, par que guarda), e uma medida só, feita no começo, envelhece.
 * Nunca rola a página com o teclado aberto: o iPhone devolve a tela ao lugar dele, e os dois ficam brigando. Quem digita usa o cartão fixo (Campo, no Passeio). */
export function useLugar(luz: RefObject<HTMLDivElement | null>, balao: RefObject<HTMLDivElement | null>, passo: Passo | null) {
  useEffect(() => {
    const raiz = document.documentElement, vv = window.visualViewport;
    const l = luz.current, b = balao.current;
    if (!passo || !l || !b) {
      // Entre um passo e outro: tudo escuro, sem iluminar o que passar por ali.
      if (l) l.style.width = l.style.height = "0px";
      return;
    }
    let quadro = 0, antes = "", tela = "", mudouEm = 0, curto = false, chegando = true;
    // Se a tela responder a cada correção com outra ao contrário, para de corrigir em vez de tremer.
    let ultima = 0, corrigiuEm = 0, voltas = 0, formato = "";
    let marcado: Element | null = null;
    l.dataset.indo = "sim"; // desliza até o alvo novo; depois acompanha sem atraso
    const chegou = setTimeout(() => { delete l.dataset.indo; }, 340);

    function arrumar() {
      quadro = requestAnimationFrame(arrumar);
      const agora = performance.now();
      const zoom = (vv?.scale ?? 1) > 1.05; // com a tela ampliada pela pessoa, vale a página inteira
      const acima = zoom ? 0 : vv?.offsetTop ?? 0, altura = zoom ? innerHeight : vv?.height ?? innerHeight;

      const el = passo!.alvo ? naTela(passo!.alvo) : null;
      if (el !== marcado) { marcado?.removeAttribute("data-alvo"); if (passo!.mexe) el?.setAttribute("data-alvo", ""); marcado = el; }
      const medida = `${innerWidth} ${altura} ${acima}`;
      if (medida !== tela) { mudouEm = tela ? agora : 0; tela = medida; curto = false; }
      b!.toggleAttribute("data-tira", curto || (altura < 480 && el !== null));

      const borda = getComputedStyle(l!.parentElement!);
      const topo = acima + Math.max(MARGEM, parseFloat(borda.paddingTop)), base = acima + altura - Math.max(MARGEM, parseFloat(borda.paddingBottom));
      const folga = passo!.justo === "altura" ? -4 : passo!.justo ? 0 : 8, lado = passo!.justo === true ? 0 : 8;
      b!.style.maxHeight = "";
      const teto = base - topo - (el ? MINIMO : 0);
      const aperta = b!.offsetHeight > teto;
      b!.toggleAttribute("data-aperta", aperta);
      if (aperta) b!.style.maxHeight = `${teto}px`;
      // O alvo não cabe inteiro com o balão completo: o balão fica compacto, até a tela mudar.
      if (el && !curto && el.getBoundingClientRect().height > espaco({ topo, base, balao: b!.offsetHeight, folga })) { curto = true; b!.toggleAttribute("data-tira", true); }
      const hb = b!.offsetHeight, lb = b!.offsetWidth;

      // Enquanto a tela ainda se ajusta (teclado subindo), só acompanha; rola quando ela para.
      const digita = document.activeElement?.matches("input:not([type=range], [type=checkbox], [type=radio]), textarea") ?? false;
      const quieta = !digita && (agora - mudouEm > 140 || !mudouEm);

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
        const forma = `${innerWidth} ${Math.round(r.height)}`;
        if (forma !== formato) { formato = forma; voltas = 0; }
        if (quieta) chegando = false;
        if (Math.abs(falta) > 1 && voltas < VAIVEM) {
          if (falta * ultima < 0 && agora - corrigiuEm < 1000) voltas++;
          ultima = falta; corrigiuEm = agora;
          scrollBy({ top: falta, behavior: "instant" });
          r = el.getBoundingClientRect();
        }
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
