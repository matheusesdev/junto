"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, CircleHelp, LayoutGrid, LogOut, MessageCircleWarning, SunMoon, Swords, Trophy, UserRound, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { refazerPasseio, sair } from "@/app/acoes";
import { Palavra, Pote } from "./Marca";
import { useDeslizar } from "./useDeslizar";

const ABAS = [
  { href: "/", nome: "Metas", move: "quadros", Icone: LayoutGrid },
  { href: "/nos-dois", nome: "Nós dois", move: "abraco", Icone: UsersRound },
  { href: "/ranking", nome: "Ranking", move: "duelo", Icone: Swords },
  { href: "/trofeus", nome: "Troféus", move: "erguer", Icone: Trophy },
];
const TITULOS: Record<string, string> = { "/": "Metas", "/minha-meta": "Metas", "/nos-dois": "Nós dois", "/nos-dois/cartela": "Cartela do par", "/ranking": "Ranking", "/trofeus": "Troféus" };

const PESSOAL = "/minha-meta";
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

export function Navegacao({ versao, sozinho, nome: eu }: { versao: string; sozinho: boolean; nome: string }) {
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
          className={em(atual, href) ? (href === "/" && atual === PESSOAL ? "ativa is-na-pessoal" : "ativa") : undefined}
          aria-current={em(caminho, href) ? "page" : undefined}
          onClick={(e) => { if (!e.metaKey && !e.ctrlKey && !e.shiftKey) ir(href); }}
        >
          <span className="cf-icone">
            {em(atual, href) && <motion.i layoutId="aba" transition={calmo ? { duration: 0 } : { type: "spring", duration: 0.42, bounce: 0.18 }} />}
            <Icone key={em(atual, href) ? vez : 0} className={vez && em(atual, href) ? `cf-move-${move}` : undefined} aria-hidden />
          </span>
          <span className="cf-aba-nome">{href === "/" ? <><span className="cf-so-fone">{nome}</span><span className="cf-so-site">Início</span></> : nome}</span>
        </Link>
      ))}
      <div className="cf-acoes cf-so-site">
        <Link href={PESSOAL} className="cf-acoes-pessoal" aria-current={caminho === PESSOAL ? "page" : undefined}>Minha meta</Link>
        <Link href="/#cartela" className="cf-guardar">Guardar dinheiro</Link>
        <Voce nome={eu} caminho={caminho} />
      </div>
    </motion.nav>
  );
}

/** No computador, o que não é uma tela fica no menu do nome. */
function Voce({ nome, caminho }: { nome: string; caminho: string }) {
  const caixa = useRef<HTMLDetailsElement>(null);
  const fechar = () => { if (caixa.current) caixa.current.open = false; };
  useEffect(fechar, [caminho]);
  useEffect(() => {
    const fora = (e: Event) => { if (!caixa.current?.contains(e.target as Node)) fechar(); };
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape" && caixa.current?.open) { fechar(); caixa.current.querySelector("summary")?.focus(); } };
    addEventListener("pointerdown", fora);
    addEventListener("focusin", fora);
    addEventListener("keydown", tecla);
    return () => { removeEventListener("pointerdown", fora); removeEventListener("focusin", fora); removeEventListener("keydown", tecla); };
  }, []);
  return (
    <details className="cf-voce" ref={caixa}>
      <summary><i aria-hidden>{nome[0]}</i><span>{nome}</span><ChevronDown aria-hidden /></summary>
      <div>
        <Link href="/nos-dois#conta" onClick={fechar}><UserRound aria-hidden />Sua conta</Link>
        <button type="button" onClick={trocarTema}><SunMoon aria-hidden />Claro ou escuro</button>
        <form action={refazerPasseio}><button type="submit"><CircleHelp aria-hidden />Como funciona</button></form>
        <Link href="/problema"><MessageCircleWarning aria-hidden />Contar um problema</Link>
        <form action={sair}><button type="submit"><LogOut aria-hidden />Sair da conta</button></form>
      </div>
    </details>
  );
}

function trocarTema(e: MouseEvent) {
  const raiz = document.documentElement;
  const novo = raiz.dataset.tema === "escuro" ? "claro" : "escuro";
  const mudar = () => { raiz.dataset.tema = novo; };
  // No computador, o tema novo se abre a partir do botão, como a tinta na bolinha.
  if (document.startViewTransition && matchMedia("(min-width: 1080px) and (prefers-reduced-motion: no-preference)").matches) {
    const r = e.currentTarget.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    document.startViewTransition(mudar).ready.then(() => raiz.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] },
      { duration: 480, easing: "cubic-bezier(.16, 1, .3, 1)", pseudoElement: "::view-transition-new(root)" },
    )).catch(() => {});
  } else mudar();
  try {
    localStorage.setItem("ct-tema", novo);
  } catch {
    // Sem armazenamento (navegação privada), o tema vale só até fechar a página.
  }
}

export function Topo() {
  const caminho = usePathname();
  return (
    <header className="ct-topo">
      <h1 className="ct-titulo">{caminho === PESSOAL ? <><span className="cf-so-fone">Metas</span><span className="cf-so-site">Minha meta</span></> : TITULOS[caminho]}</h1>
      {em(caminho, "/") && <form action={refazerPasseio}><button type="submit" className="ct-redondo" aria-label="Fazer o passeio que mostra como funciona" title="Como funciona"><CircleHelp aria-hidden /></button></form>}
      <button className="ct-redondo" onClick={trocarTema} aria-label="Trocar entre tema claro e escuro"><SunMoon aria-hidden /></button>
    </header>
  );
}
