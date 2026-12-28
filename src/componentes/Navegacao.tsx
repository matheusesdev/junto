"use client";

import { motion, useReducedMotion } from "framer-motion";
import { CircleHelp, LayoutGrid, SunMoon, Swords, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { refazerPasseio } from "@/app/acoes";
import { Palavra, Pote } from "./Marca";
import { useDeslizar } from "./useDeslizar";

const ABAS = [
  { href: "/", nome: "Metas", move: "quadros", Icone: LayoutGrid },
  { href: "/nos-dois", nome: "Nós dois", move: "abraco", Icone: UsersRound },
  { href: "/ranking", nome: "Ranking", move: "duelo", Icone: Swords },
  { href: "/trofeus", nome: "Troféus", move: "erguer", Icone: Trophy },
];
const TITULOS: Record<string, string> = { "/": "Metas", "/minha-meta": "Metas", "/nos-dois": "Nós dois", "/nos-dois/cartela": "Cartela do par", "/ranking": "Ranking", "/trofeus": "Troféus" };

const em = (caminho: string, href: string) => (href === "/" ? caminho === "/" || caminho === "/minha-meta" : caminho.startsWith(href));

/** O menu encolhe quando a página desce e volta quando ela sobe, no topo ou ao trocar de tela. No computador, o CSS ignora. */
function useCurto(caminho: string) {
  const [curto, setCurto] = useState({ caminho, sim: false });
  useEffect(() => {
    let antes = scrollY;
    const rolou = () => {
      // Sem o vai e vem elástico do iPhone nas pontas.
      const y = Math.max(0, Math.min(scrollY, document.documentElement.scrollHeight - innerHeight));
      const parado = "passeio" in document.documentElement.dataset || "digitando" in document.documentElement.dataset;
      if (y >= 40 && !parado && Math.abs(y - antes) < 10) return;
      const sim = !parado && y >= 40 && y > antes;
      antes = y;
      setCurto((c) => (c.sim === sim && c.caminho === caminho ? c : { caminho, sim }));
    };
    addEventListener("scroll", rolou, { passive: true });
    return () => removeEventListener("scroll", rolou);
  }, [caminho]);
  return curto.sim && curto.caminho === caminho;
}

/** Sem nenhum toque por este tempo, para de perguntar, para não gastar bateria nem o plano gratuito. */
const PAUSA = 5 * 60_000;
/** Quem tocou na tela há pouco vê as novidades mais rápido. */
const MEXENDO = 30_000;

export function Navegacao({ versao, sozinho }: { versao: string; sozinho: boolean }) {
  const caminho = usePathname();
  const router = useRouter();
  const calmo = useReducedMotion();
  // A pílula responde ao toque na hora, antes de a próxima tela chegar.
  const [toque, setToque] = useState<{ de: string; para: string } | null>(null);
  const atual = toque?.de === caminho ? toque.para : caminho;

  const curto = useCurto(caminho);
  const ir = (para: string) => { setToque({ de: caminho, para }); setVez((v) => v + 1); };
  useDeslizar(caminho, (para) => { ir(para); router.push(para); });
  // Cada troca refaz a animação do ícone; ao abrir o Juntô, ele fica quieto.
  const [vez, setVez] = useState(0);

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
      let espera = sozinho || Date.now() - ultimoToque > MEXENDO ? 15_000 : 4000;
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
      const lento = Date.now() - ultimoToque > MEXENDO;
      ultimoToque = Date.now();
      if (estavaParado || lento) olhar();
    };
    relogio = setTimeout(olhar, 4000);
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
    <motion.nav layoutRoot className={`ct-trilho${curto ? " is-curto" : ""}`} aria-label="Principal">
      <div className="ct-marca"><span className="ct-marca-selo"><Pote /></span><Palavra /></div>
      {ABAS.map(({ href, nome, move, Icone }) => (
        <Link
          key={href}
          href={href}
          className={em(atual, href) ? "ativa" : undefined}
          aria-current={em(caminho, href) ? "page" : undefined}
          onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) ir(href); }}
        >
          <span className="cf-icone">
            {em(atual, href) && <motion.i layoutId="aba" transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.42, bounce: 0.18 }} />}
            <Icone key={em(atual, href) ? vez : 0} className={vez && em(atual, href) ? `cf-move-${move}` : undefined} aria-hidden />
          </span>
          <span className="cf-aba-nome">{nome}</span>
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
