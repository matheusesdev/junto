"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CircleHelp, LayoutGrid, SunMoon, Swords, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { refazerPasseio } from "@/app/acoes";
import { Palavra, Pote } from "./Marca";

const ABAS = [
  { href: "/", nome: "Metas", Icone: LayoutGrid },
  { href: "/nos-dois", nome: "Nós dois", Icone: UsersRound },
  { href: "/ranking", nome: "Ranking", Icone: Swords },
  { href: "/trofeus", nome: "Troféus", Icone: Trophy },
];
const TITULOS: Record<string, string> = { "/": "Metas", "/minha-meta": "Metas", "/nos-dois": "Nós dois", "/nos-dois/cartela": "Cartela do par", "/ranking": "Ranking", "/trofeus": "Troféus" };

const em = (caminho: string, href: string) => (href === "/" ? caminho === "/" || caminho === "/minha-meta" : caminho.startsWith(href));

/** Sem nenhum toque por este tempo, para de perguntar, para não gastar bateria nem o plano gratuito. */
const PAUSA = 10 * 60_000;

export function Navegacao({ versao, sozinho }: { versao: string; sozinho: boolean }) {
  const caminho = usePathname();
  const router = useRouter();
  const calmo = useReducedMotion();
  // A pílula responde ao toque na hora, antes de a próxima tela chegar.
  const [toque, setToque] = useState<{ de: string; para: string } | null>(null);
  const atual = toque?.de === caminho ? toque.para : caminho;

  // Quase ao vivo: pergunta se algo mudou e só então busca a tela nova.
  const naTela = useRef(versao);
  useEffect(() => { naTela.current = versao; }, [versao]);
  useEffect(() => {
    let vivo = true;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    let ultimoToque = Date.now();
    let perguntando = false;
    const parado = () => document.visibilityState !== "visible" || Date.now() - ultimoToque > PAUSA;
    async function olhar() {
      clearTimeout(relogio);
      relogio = undefined;
      if (perguntando || parado()) return;
      perguntando = true;
      // Quem está mexendo vê na hora; tela esquecida aberta, ou sem par, pergunta menos.
      let espera = sozinho || Date.now() - ultimoToque > 60_000 ? 10_000 : 2500;
      try {
        const r = await fetch("/novidades", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        // 401: a sessão acabou, e a tela nova leva para a entrada.
        if (r.status === 401 || (r.ok && (await r.text()) !== naTela.current)) { if (vivo) router.refresh(); }
        else if (!r.ok) espera = 15_000;
      } catch {
        espera = 15_000; // sem internet
      }
      perguntando = false;
      if (vivo) relogio = setTimeout(olhar, espera);
    }
    const voltou = () => {
      ultimoToque = Date.now();
      olhar();
    };
    const tocou = () => {
      const estavaParado = parado();
      const lento = Date.now() - ultimoToque > 60_000;
      ultimoToque = Date.now();
      if (estavaParado || lento) olhar();
    };
    relogio = setTimeout(olhar, 2500);
    document.addEventListener("visibilitychange", voltou);
    window.addEventListener("pointerdown", tocou);
    window.addEventListener("keydown", tocou);
    return () => {
      vivo = false;
      clearTimeout(relogio);
      document.removeEventListener("visibilitychange", voltou);
      window.removeEventListener("pointerdown", tocou);
      window.removeEventListener("keydown", tocou);
    };
  }, [router, sozinho]);

  return (
    <motion.nav layoutRoot className="ct-trilho" aria-label="Principal">
      <div className="ct-marca"><span className="ct-marca-selo"><Pote /></span><Palavra /></div>
      {ABAS.map(({ href, nome, Icone }) => (
        <Link
          key={href}
          href={href}
          className={em(atual, href) ? "ativa" : undefined}
          aria-current={em(caminho, href) ? "page" : undefined}
          onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) setToque({ de: caminho, para: href }); }}
        >
          <span className="cf-icone">
            {em(atual, href) && <motion.i layoutId="aba" transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.42, bounce: 0.18 }} />}
            <Icone aria-hidden />
          </span>
          {nome}
        </Link>
      ))}
    </motion.nav>
  );
}

function trocarTema() {
  const raiz = document.documentElement;
  raiz.dataset.tema = raiz.dataset.tema === "escuro" ? "claro" : "escuro";
  try {
    localStorage.setItem("ct-tema", raiz.dataset.tema);
  } catch {
    // Sem armazenamento (navegação privada), o tema vale só até fechar a página.
  }
}

export function Topo() {
  const caminho = usePathname();
  return (
    <header className="ct-topo">
      <h1 className="ct-titulo">{TITULOS[caminho]}</h1>
      {em(caminho, "/") && <form action={refazerPasseio}><button type="submit" className="ct-redondo" aria-label="Fazer o passeio que mostra como funciona" title="Como funciona"><CircleHelp aria-hidden /></button></form>}
      <button className="ct-redondo" onClick={trocarTema} aria-label="Trocar entre tema claro e escuro"><SunMoon aria-hidden /></button>
    </header>
  );
}
