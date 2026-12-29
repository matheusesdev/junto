"use client";

import { useReducedMotion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LETRA } from "@/lib/passarinho";
import { reais } from "@/lib/regras";
import { acabou, devendo, NOVO, noPote, OVINHOS, partes, RESPOSTAS, type Treino as Estado } from "@/lib/treino";
import { AnimatedNumber } from "../easyui/AnimatedNumber";
import { usePiscadas } from "../piscadas";
import { voar } from "../pote/avisos";
import type { Cena } from "../pote/cena";

const PENSA = 1100; // quanto o par demora para responder

/** A pessoa experimenta antes de criar a conta: choca os ovinhos, eles caem no pote de verdade e o par responde. */
export function Treino() {
  const calmo = useReducedMotion() ?? false;
  const [treino, setTreino] = useState<Estado>(NOVO);
  const [tocados, setTocados] = useState<number[]>([]); // vale no toque; o valor só entra na conta quando cai no pote
  const [frase, setFrase] = useState("");
  const [semPote, setSemPote] = useState(false);
  const tela = useRef<HTMLCanvasElement>(null);
  const ninho = useRef<HTMLDivElement>(null);
  const cena = useRef<Cena | null>(null);
  const lista = useRef(noPote(NOVO));
  const vez = useRef(0); // recomeçar no meio de um voo não deixa o filhote antigo cair no pote novo
  usePiscadas(ninho);

  const [eu, par] = partes(treino);
  const fim = acabou(treino);

  useEffect(() => {
    lista.current = noPote(treino);
    cena.current?.sincronizar(lista.current, lista.current.length);
  }, [treino]);

  // O pote em 3D só carrega quando está perto de aparecer: o texto da página vem primeiro.
  useEffect(() => {
    let vivo = true, limpar = () => {};
    const abrir = async () => {
      const [{ criarCena }] = await Promise.all([import("../pote/cena"), document.fonts.load(LETRA).catch(() => {})]);
      if (!vivo || !tela.current) return;
      const c = criarCena(tela.current, calmo);
      cena.current = c;
      c.colorir();
      const tamanho = new ResizeObserver(() => c.redimensionar());
      tamanho.observe(tela.current);
      limpar = () => { tamanho.disconnect(); c.destruir(); cena.current = null; };
      c.sincronizar(lista.current, lista.current.length);
    };
    const olheiro = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      olheiro.disconnect();
      abrir().catch(() => vivo && setSemPote(true)); // sem 3D, ficam os números
    }, { rootMargin: "200px" });
    olheiro.observe(tela.current!);
    return () => { vivo = false; olheiro.disconnect(); limpar(); };
  }, [calmo]);

  // O par responde, um valor por vez.
  const deve = devendo(treino);
  useEffect(() => {
    if (deve <= 0) return;
    const relogio = setTimeout(() => {
      const [meu, dele] = partes(treino);
      const valor = RESPOSTAS[treino.respondidas];
      setFrase(`Seu par guardou ${reais(valor)}${dele <= meu && dele + valor > meu ? " e passou você" : ""}`);
      setTreino((t) => ({ ...t, respondidas: t.respondidas + 1 }));
    }, PENSA);
    return () => clearTimeout(relogio);
  }, [deve, treino]);

  async function guardar(i: number, el: HTMLElement) {
    if (tocados.includes(i)) return;
    setTocados((t) => [...t, i]);
    navigator.vibrate?.(12);
    const nesta = vez.current;
    if (!calmo) {
      el.animate([{ transform: "none" }, { transform: "rotate(-13deg) scale(1.08)" }, { transform: "rotate(11deg) scale(1.14)" }, { transform: "rotate(-5deg) scale(1.05)" }, { transform: "none" }], { duration: 460, easing: "ease-out" });
      const alvo = tela.current?.getBoundingClientRect();
      if (alvo?.height) await voar(el.getBoundingClientRect(), alvo, OVINHOS[i], 1);
    }
    if (nesta !== vez.current) return;
    setTreino((t) => {
      const [meu, dele] = partes(t);
      setFrase(`Você guardou ${reais(OVINHOS[i])}${meu <= dele && meu + OVINHOS[i] > dele ? " e passou na frente" : ""}`);
      return { ...t, meus: [...t.meus, i] };
    });
  }

  function recomecar() {
    vez.current++;
    setTocados([]);
    setFrase("");
    setTreino(NOVO);
    ninho.current!.querySelector("button")!.focus({ preventScroll: true });
  }

  return (
    <div className={`cv-mao${semPote ? " is-sem-pote" : ""}`} role="group" aria-label="Experimente o Juntô">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="cv-mao-foto" src="/conheca/mao.webp" alt="" width={1240} height={1400} fetchPriority="high" />
      <div className="cv-aparelho">
        <div className="cv-treino">
          <div className="cv-ilha" aria-hidden />
          <p className="cv-pote-nome">No pote de vocês</p>
          <div className="cv-total"><AnimatedNumber value={eu + par} prefix={"R$\u00a0"} /></div>
          <canvas ref={tela} aria-hidden />
          <div className="cv-disputa" style={{ "--eu": eu / (eu + par) } as CSSProperties}>
            <p><b>Você</b> {reais(eu)}</p><p><b>Seu par</b> {reais(par)}</p>
            <span aria-hidden><i /><i /></span>
          </div>
          <div className="cv-ninho" ref={ninho}>
            {OVINHOS.map((valor, i) => (
              <button key={i} type="button" className={`cf-bola cf-ovo${tocados.includes(i) ? " cheia" : ""}`} data-v={valor} aria-pressed={tocados.includes(i)} aria-label={`Guardar ${reais(valor)}`} onClick={(e) => guardar(i, e.currentTarget)}>{valor}</button>
            ))}
          </div>
          <div className="cv-treino-pe">
            {fim ? <><a className="cv-botao" href="/criar-conta">Criar conta grátis</a><button type="button" className="cf-link" onClick={recomecar}><RotateCcw size={16} aria-hidden /> De novo</button></>
              : <p>É só um treino: nada aqui é salvo.</p>}
          </div>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="cv-mao-foto is-dedos" src="/conheca/dedos.webp" alt="" width={1240} height={1400} />
      <p className="cv-frase" aria-live="polite" key={frase}>{fim ? "Você venceu! Agora, valendo." : frase || "Toque num ovinho para guardar."}</p>
    </div>
  );
}
