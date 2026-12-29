"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Maximize2, Minimize2 } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import { LETRA } from "@/lib/passarinho";
import { reais } from "@/lib/regras";
import { AnimatedNumber } from "./easyui/AnimatedNumber";
import { ouvirPote, voar } from "./pote/avisos";
import type { Cena, NoPote } from "./pote/cena";

const PREFIXO = "R$\u00a0";
const SEGURA = 8000; // tempo para o servidor confirmar uma bolinha recém-marcada

type Props = {
  /** O estilo das cores do casal: quando muda, o pote pinta os filhotes de novo. */
  cores: string; eu: number; nomes: [string, string]; partes: [number, number]; saldo: number; retirado: number; rendeu: number; emDupla: boolean; bolinhas: NoPote[]; quantas: number; children: ReactNode };

/** Cartão do total: o pote com os filhotes dos dois, o valor somado e as novidades do par. */
export function Juntos({ cores, eu, nomes, partes, saldo: total, retirado, rendeu, emDupla, bolinhas, quantas, children }: Props) {
  const par = eu === 1 ? 2 : 1;
  const calmo = useReducedMotion() ?? false;

  const caixa = useRef<HTMLButtonElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const pilula = useRef<HTMLDivElement>(null);
  const cena = useRef<Cena | null>(null);
  const servidor = useRef({ bolinhas, quantas });
  // Mudanças minhas que o servidor ainda não devolveu.
  const pendentes = useRef(new Map<string, { b: NoPote | null; ate: number; voando?: boolean }>());

  const [semPote, setSemPote] = useState(false);
  const [grande, setGrande] = useState(false);
  const [longe, setLonge] = useState(false);
  const [novidade, setNovidade] = useState<{ chave: number; texto: string } | null>(null);
  const [batida, setBatida] = useState(0);

  const alinhar = useCallback(() => {
    const lista = new Map(servidor.current.bolinhas.map((b) => [b.id, b]));
    for (const [id, p] of pendentes.current) {
      // No ar: só entra no pote quando pousar, mesmo que o servidor já saiba dela.
      if (p.voando) lista.delete(id);
      else if (p.ate < Date.now() || lista.has(id) === (p.b !== null)) pendentes.current.delete(id);
      else if (p.b) lista.set(id, p.b);
      else lista.delete(id);
    }
    cena.current?.sincronizar([...lista.values()], Math.max(servidor.current.quantas, lista.size));
  }, []);

  useEffect(() => {
    servidor.current = { bolinhas, quantas };
    alinhar();
  }, [bolinhas, quantas, alinhar]);

  useEffect(() => { cena.current?.colorir(); }, [cores]);

  // A cena 3D carrega depois da página, para a cartela abrir rápido.
  useEffect(() => {
    let vivo = true;
    let limpar = () => {};
    (async () => {
      const [{ criarCena }] = await Promise.all([import("./pote/cena"), document.fonts.load(LETRA).catch(() => {})]);
      if (!vivo || !tela.current) return;
      const c = criarCena(tela.current, calmo);
      cena.current = c;
      c.colorir();
      const tamanho = new ResizeObserver(() => c.redimensionar());
      tamanho.observe(tela.current);
      const tema = new MutationObserver(() => c.colorir());
      tema.observe(document.documentElement, { attributeFilter: ["data-tema"] });
      limpar = () => { tamanho.disconnect(); tema.disconnect(); c.destruir(); cena.current = null; };
      alinhar();
    })().catch(() => vivo && setSemPote(true)); // sem WebGL, fica só o número
    return () => { vivo = false; limpar(); };
  }, [calmo, alinhar]);

  useEffect(() => ouvirPote(async (r) => {
    if (r.tipo === "festa") return cena.current?.pular();
    if (r.tipo === "tirou") {
      pendentes.current.set(r.id, { b: null, ate: Date.now() + SEGURA });
      return alinhar();
    }
    const b = { id: r.id, valor: r.valor, dono: eu };
    const voo = { b, ate: Date.now() + SEGURA, voando: true };
    pendentes.current.set(r.id, voo);
    // No computador o pote é grande: com um pedaço dele à vista, o filhote ainda cai nele, logo abaixo do cabeçalho.
    const pote = matchMedia("(min-width: 1080px)").matches && caixa.current?.getBoundingClientRect();
    const alvo = pote && pote.top <= -8 && pote.bottom > 160 ? new DOMRect(pote.left, 80, pote.width, 1) : [caixa.current, pilula.current].map((e) => e?.getBoundingClientRect()).find((a) => a && a.width > 0 && a.top > -8 && a.top < innerHeight)
      ?? new DOMRect(innerWidth / 2, 20, 1, 1);
    if (!calmo) await voar(r.de, alvo, r.valor, eu);
    // Se foi desfeita durante o voo, não entra.
    if (pendentes.current.get(r.id) !== voo) return;
    pendentes.current.set(r.id, { b, ate: Date.now() + SEGURA });
    alinhar();
    setBatida((n) => n + 1);
  }), [alinhar, calmo, eu]);

  // Novidades: o que o par acabou de guardar e quem passou quem.
  const anterior = useRef({ partes, retirado, rendeu });
  const [meu, dele] = [partes[eu - 1], partes[par - 1]];
  useEffect(() => {
    const { partes: antes, retirado: retiradoAntes, rendeu: rendeuAntes } = anterior.current;
    anterior.current = { partes, retirado, rendeu };
    const [meuAntes, deleAntes] = [antes[eu - 1], antes[par - 1]];
    const texto =
      retirado > retiradoAntes ? `Saíram ${reais(retirado - retiradoAntes)} do pote` :
      rendeu > rendeuAntes ? `O dinheiro rendeu ${reais(rendeu - rendeuAntes)}` :
      !emDupla && meu > dele && meuAntes <= deleAntes && dele > 0 && meu > meuAntes ? `Você passou ${nomes[par - 1]}`
      : !emDupla && dele > meu && deleAntes <= meuAntes && meu > 0 && dele > deleAntes ? `${nomes[par - 1]} passou você`
      : dele > deleAntes ? `${nomes[par - 1]} guardou ${reais(dele - deleAntes)}`
      : null;
    if (texto) setNovidade((n) => ({ chave: (n?.chave ?? 0) + 1, texto }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meu, dele, retirado, rendeu]);
  useEffect(() => {
    if (!novidade) return;
    const t = setTimeout(() => setNovidade((n) => (n?.chave === novidade.chave ? null : n)), 5000);
    return () => clearTimeout(t);
  }, [novidade]);

  useEffect(() => {
    const alvo = semPote ? caixa.current!.parentElement! : caixa.current!;
    const o = new IntersectionObserver(([e]) => setLonge(!e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: "-40px 0px 0px" });
    o.observe(alvo);
    return () => o.disconnect();
  }, [semPote]);

  // Ampliar: troca o tamanho e anima a partir de onde o pote estava.
  const deOnde = useRef<DOMRect | null>(null);
  useLayoutEffect(() => {
    const antes = deOnde.current;
    deOnde.current = null;
    if (!antes || calmo || !caixa.current) return;
    const d = caixa.current.getBoundingClientRect();
    caixa.current.animate(
      [{ transformOrigin: "0 0", transform: `translate(${antes.left - d.left}px, ${antes.top - d.top}px) scale(${antes.width / d.width}, ${antes.height / d.height})` }, { transformOrigin: "0 0", transform: "none" }],
      { duration: 380, easing: "cubic-bezier(.32,.72,0,1)" },
    );
  }, [grande, calmo]);

  // Arrastar inclina o pote; um toque amplia.
  const dedo = useRef<{ x: number; arrastou: boolean } | null>(null);
  const mover = (e: PointerEvent) => {
    if (!dedo.current) return;
    const d = e.clientX - dedo.current.x;
    if (!dedo.current.arrastou && Math.abs(d) < 6) return;
    if (!dedo.current.arrastou) e.currentTarget.setPointerCapture(e.pointerId);
    dedo.current.arrastou = true;
    cena.current?.inclinar(-d / 150);
  };
  const soltar = () => cena.current?.inclinar(0);

  return (
    <>
      <section className={`ct-cartao cf-juntos${grande ? " is-grande" : ""}${semPote ? " is-sem-pote" : ""}`} aria-label="Total dos dois">
        <div className="cf-soma">
          <p className="cf-novidade" aria-live="polite">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={novidade?.chave ?? "titulo"}
                className={novidade ? "is-nova" : undefined}
                initial={calmo ? { opacity: 0 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={calmo ? { opacity: 0 } : { opacity: 0, y: -14 }}
                transition={{ duration: 0.26, ease: [0.23, 1, 0.32, 1] }}
              >
                {novidade?.texto ?? (retirado || rendeu ? "No pote de vocês" : "Juntos, vocês guardaram")}
              </motion.span>
            </AnimatePresence>
          </p>
          <div className="cf-total" style={{ "--letras": reais(total).length } as CSSProperties}><AnimatedNumber value={total} prefix={PREFIXO} /></div>
        </div>
        <button
          ref={caixa}
          type="button"
          className="cf-pote"
          aria-expanded={grande}
          aria-label={grande ? "Diminuir o pote" : "Ampliar o pote"}
          onPointerDown={(e) => { dedo.current = { x: e.clientX, arrastou: false }; }}
          onPointerMove={mover}
          onPointerUp={soltar}
          onPointerCancel={() => { dedo.current = null; soltar(); }}
          onPointerLeave={() => { if (!dedo.current?.arrastou) dedo.current = null; }}
          onClick={() => {
            const arrastou = dedo.current?.arrastou;
            dedo.current = null;
            if (arrastou) return;
            deOnde.current = caixa.current!.getBoundingClientRect();
            setGrande((g) => !g);
            cena.current?.pular();
          }}
        >
          <canvas ref={tela} aria-hidden />
          {grande ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
        </button>
        {grande && <p className="cf-pote-dica">Arraste para os lados para inclinar o pote.</p>}
        <div className="cf-juntos-pe">{children}</div>
      </section>

      {/* Com o cartão fora da tela, o total acompanha a cartela */}
      <AnimatePresence>
        {longe && (
          <motion.div
            className="cf-pilula" aria-hidden
            initial={calmo ? { opacity: 0 } : { opacity: 0, y: -24, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={calmo ? { opacity: 0 } : { opacity: 0, y: -24, x: "-50%" }}
            transition={{ type: "spring", duration: 0.4, bounce: 0.15 }}
          >
            <div ref={pilula} key={batida} className={batida ? "is-batida" : undefined}>
              Juntos <AnimatedNumber value={total} prefix={PREFIXO} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
