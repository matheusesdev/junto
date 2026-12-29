"use client";

import { useReducedMotion } from "framer-motion";
import { Landmark, Pointer, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { reais } from "@/lib/regras";
import { AnimatedNumber } from "../easyui/AnimatedNumber";

const TINHA = 300, VALOR = 50;
const FALAS = [
  "Primeiro, alguém guarda no banco.",
  "O dinheiro já está na conta, e o Juntô não ficou sabendo. Falta tocar no ovinho.",
  "Pronto, anotado à mão. O Juntô só sabe o que vocês marcam.",
];
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

/** O banco de um lado, o Juntô do outro e o fio solto no meio: guardar e anotar são dois gestos da pessoa.
 * Uma mão mostra uma vez, quando a parte aparece; depois, quem visita pode fazer. */
export function Anota() {
  const calmo = useReducedMotion() ?? false;
  const [passo, setPasso] = useState(0); // 0: nada, 1: guardou no banco, 2: anotou no Juntô
  const caixa = useRef<HTMLDivElement>(null);
  const banco = useRef<HTMLButtonElement>(null);
  const ovo = useRef<HTMLButtonElement>(null);
  const denovo = useRef<HTMLButtonElement>(null);
  const mao = useRef<HTMLSpanElement>(null);
  const mostrando = useRef(true);

  useEffect(() => {
    let vivo = true;
    const segue = () => vivo && mostrando.current;
    const tocar = async (alvo: HTMLElement, chegar: number) => {
      const a = alvo.getBoundingClientRect(), c = caixa.current!.getBoundingClientRect(), m = mao.current!;
      const fim = `translate(${a.left - c.left + a.width * 0.62}px, ${a.top - c.top + a.height * 0.6}px)`;
      await m.animate([{ opacity: 1, transform: fim }], { duration: chegar, easing: "cubic-bezier(.45, 0, .15, 1)", fill: "forwards" }).finished;
      await m.animate([{ transform: fim }, { transform: `${fim} scale(.8)` }, { transform: fim }], { duration: 320 }).finished;
    };
    const mostrar = async () => {
      if (calmo) return setPasso(2);
      await espera(700);
      if (!segue()) return;
      await tocar(banco.current!, 1000);
      if (!segue()) return;
      setPasso(1);
      await espera(2600);
      if (!segue()) return;
      await tocar(ovo.current!, 1100);
      if (!segue()) return;
      setPasso(2);
      mao.current!.animate([{ opacity: 0 }], { duration: 400, delay: 500, fill: "forwards" });
    };
    const olheiro = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olheiro.disconnect();
      mostrar().catch(() => {}); // a página foi trocada no meio do gesto
    }, { threshold: 0.7 });
    olheiro.observe(caixa.current!);
    return () => { vivo = false; olheiro.disconnect(); };
  }, [calmo]);

  /** Quem toca assume o comando: a mão sai de cena. */
  function tocou(novo: number) {
    mostrando.current = false;
    for (const a of mao.current!.getAnimations()) a.cancel();
    setPasso(novo);
    // O botão tocado se desliga: o teclado segue para o próximo gesto.
    requestAnimationFrame(() => [banco, ovo, denovo][novo].current?.focus({ preventScroll: true }));
  }

  return (
    <div className="cv-anota" data-passo={passo} ref={caixa} role="group" aria-label="O banco e o Juntô não se falam">
      <div className="cv-conta">
        <h3><Landmark aria-hidden /> No banco de vocês</h3>
        <div className="cv-anota-valor"><AnimatedNumber value={TINHA + (passo > 0 ? VALOR : 0)} prefix={"R$\u00a0"} /></div>
        <button ref={banco} type="button" disabled={passo > 0} onClick={() => tocou(1)}>{passo > 0 ? `${reais(VALOR)} guardados` : `Guardar ${reais(VALOR)}`}</button>
      </div>
      <div className="cv-fio">
        <svg viewBox="0 0 240 90" fill="none" aria-hidden>
          <g className="cv-fio-ponta">
            <path d="M0 45C30 45 34 62 62 58" /><path className="is-cheio" d="M60 42h16a16 16 0 0 1 0 32H60z" /><path d="M92 51h12M92 65h12" />
          </g>
          <g className="cv-fio-ponta">
            <path d="M240 45C212 45 204 26 178 30" /><path className="is-cheio" d="M180 14h-16a16 16 0 0 0 0 32h16z" />
          </g>
        </svg>
        <p>Nenhuma ligação</p>
      </div>
      <div className="cv-caderno">
        <h3>No Juntô</h3>
        <div className="cv-anota-valor"><AnimatedNumber value={TINHA + (passo > 1 ? VALOR : 0)} prefix={"R$\u00a0"} /></div>
        <div className="cv-caderno-ninho">
          {[100, 100, 100].map((v, i) => <span key={i} className="cf-bola cf-ovo cheia" data-v={v} aria-hidden>{v}</span>)}
          <button ref={ovo} type="button" className={`cf-bola cf-ovo${passo > 1 ? " cheia" : ""}`} data-v={VALOR} disabled={passo !== 1} aria-label={`Anotar ${reais(VALOR)} no Juntô`} onClick={() => tocou(2)}>{VALOR}</button>
        </div>
      </div>
      <div className="cv-anota-pe">
        <p aria-live="polite">{FALAS[passo]}</p>
        <button ref={denovo} type="button" className="cf-link" hidden={passo < 2} onClick={() => tocou(0)}><RotateCcw size={16} aria-hidden /> Faça você</button>
      </div>
      <span className="cv-anota-mao" ref={mao} aria-hidden><Pointer /></span>
    </div>
  );
}
