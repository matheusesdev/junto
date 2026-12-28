"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Bell, FileText, Flag, LayoutGrid, Palette, ReceiptText, Route, UserRound, UserRoundPlus, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, useTransition, type KeyboardEvent, type MouseEvent } from "react";
import { abrirParte, TROCOU } from "./partes";

const ICONES = { convite: UserRoundPlus, meta: Flag, trilha: Route, historico: ReceiptText, pote: Wallet, duas: LayoutGrid, relatorio: FileText, lembretes: Bell, cores: Palette, perfil: UserRound };
/** `ancora`: o elemento que abre a parte pelo endereço, como em /nos-dois#conta. */
export type Item = { parte: keyof typeof ICONES; ancora: string; nome: string; estado: string };

const doEndereco = () => { try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; } };

/** Só no computador: o menu de Nós dois. Cada parte é uma bolinha, e a que está aberta fica marcada, como na cartela. */
export function Indice({ grupos }: { grupos: { nome: string; itens: Item[] }[] }) {
  const itens = grupos.flatMap((g) => g.itens);
  const [aberta, setAberta] = useState<string>(itens[0].parte);
  const atual = itens.some((i) => i.parte === aberta) ? aberta : itens[0].parte;
  const calmo = useReducedMotion();
  const lista = useRef<HTMLElement>(null);

  // Antes de a tela aparecer, para não piscar a parte errada.
  useLayoutEffect(() => {
    const trocou = (e: Event) => setAberta((e as CustomEvent<string>).detail);
    addEventListener(TROCOU, trocou);
    abrirParte(doEndereco() ?? document.querySelector(".cf-parte"));
    return () => removeEventListener(TROCOU, trocou);
  }, []);

  useEffect(() => {
    const voltou = () => { if (location.pathname === "/nos-dois") abrirParte(doEndereco() ?? document.querySelector(".cf-parte"), true); };
    // Um link de fora do menu para outra parte desta mesma tela não avisa que o endereço mudou.
    const clicou = (e: Event) => {
      const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href*='#']") : null;
      if (a && !a.closest(".cf-indice") && a.pathname === location.pathname) abrirParte(document.getElementById(a.hash.slice(1)), true);
    };
    addEventListener("popstate", voltou);
    addEventListener("hashchange", voltou);
    document.addEventListener("click", clicou);
    return () => { removeEventListener("popstate", voltou); removeEventListener("hashchange", voltou); document.removeEventListener("click", clicou); };
  }, []);

  function ir(e: MouseEvent<HTMLAnchorElement>, i: Item) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (i.parte === atual) return scrollTo({ top: 0, behavior: calmo ? "instant" : "smooth" });
    const bola = e.currentTarget.querySelector<HTMLElement>(".cf-bola")!;
    const r = bola.getBoundingClientRect();
    // A tinta entra pelo lado de onde veio o clique.
    if (e.detail) { bola.style.setProperty("--x", `${Math.min(r.width, Math.max(0, e.clientX - r.left))}px`); bola.style.setProperty("--y", `${e.clientY - r.top}px`); }
    history.pushState(null, "", `#${i.ancora}`);
    scrollTo({ top: 0, behavior: "instant" });
    abrirParte(document.getElementById(i.ancora), true);
  }

  function setas(e: KeyboardEvent) {
    const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (!passo) return;
    const links = [...lista.current!.querySelectorAll("a")];
    const n = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (n < 0) return;
    e.preventDefault();
    links[(n + passo + links.length) % links.length].focus();
  }

  return (
    <motion.nav layoutRoot ref={lista} className="cf-indice cf-so-site" aria-label="Partes de Nós dois" onKeyDown={setas}>
      {grupos.map((g) => (
        <div key={g.nome}>
          <p>{g.nome}</p>
          <ul>
            {g.itens.map((i) => {
              const Icone = ICONES[i.parte], aqui = i.parte === atual;
              return (
                <li key={i.parte}>
                  <a href={`#${i.ancora}`} aria-current={aqui ? "true" : undefined} onClick={(e) => ir(e, i)}>
                    {aqui && <motion.i layoutId="parte" transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.45, bounce: 0.14 }} />}
                    <span className={`cf-bola${aqui ? " cheia" : ""}`} aria-hidden><Icone /></span>
                    <span><b>{i.nome}</b><small>{i.estado}</small></span>
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </motion.nav>
  );
}

/** Mês e pessoa ficam no endereço: voltar no navegador desfaz o filtro. */
export function Filtro({ mes, quem, meses, nomes }: { mes: string | null; quem: number | null; meses: [string, string][]; nomes: [string, string] }) {
  const router = useRouter();
  const calmo = useReducedMotion();
  const [lendo, iniciar] = useTransition();
  // Responde ao clique na hora; o endereço confirma depois.
  const [pedido, setPedido] = useState<{ mes: string; quem: string } | null>(null);
  const vale = lendo && pedido ? pedido : { mes: mes ?? "", quem: String(quem ?? "") };
  const ir = (m: string, q: string) => {
    const p = new URLSearchParams({ ...(m && { mes: m }), ...(q && { quem: q }) }).toString();
    setPedido({ mes: m, quem: q });
    iniciar(() => router.push(`/nos-dois${p && `?${p}`}#registros`, { scroll: false }));
  };
  return (
    <div className="cf-filtro" data-lendo={lendo || undefined}>
      <select aria-label="Mês" value={vale.mes} onChange={(e) => ir(e.target.value, vale.quem)}>
        <option value="">Mais recentes</option>
        {meses.map(([m, nome]) => <option key={m} value={m}>{nome}</option>)}
      </select>
      <div role="group" aria-label="De quem">
        {["Os dois", ...nomes].map((n, i) => {
          const q = i ? String(i) : "", aqui = vale.quem === q;
          return (
            <button key={i} type="button" className={i ? `p${i}` : undefined} aria-pressed={aqui} onClick={() => { if (!aqui) ir(vale.mes, q); }}>
              {aqui && <motion.i layoutId="quem" transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.4, bounce: 0.14 }} />}
              <span>{n}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
