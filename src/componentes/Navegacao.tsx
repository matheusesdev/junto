"use client";

import { motion, useReducedMotion } from "framer-motion";
import { LayoutGrid, PiggyBank, SunMoon, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const ABAS = [
  { href: "/", nome: "Cartela", Icone: LayoutGrid },
  { href: "/nos-dois", nome: "Nós dois", Icone: UsersRound },
  { href: "/ranking", nome: "Ranking", Icone: Trophy },
];
const TITULOS: Record<string, string> = { "/": "Minha cartela", "/nos-dois": "Nós dois", "/nos-dois/cartela": "Cartela do par", "/ranking": "Ranking" };

const em = (caminho: string, href: string) => (href === "/" ? caminho === "/" : caminho.startsWith(href));

export function Navegacao() {
  const caminho = usePathname();
  const router = useRouter();
  const calmo = useReducedMotion();
  // A pílula responde ao toque na hora, antes de a próxima tela chegar.
  const [toque, setToque] = useState<{ de: string; para: string } | null>(null);
  const atual = toque?.de === caminho ? toque.para : caminho;

  // Traz o que o par marcou, sem precisar recarregar a tela.
  useEffect(() => {
    const atualizar = () => document.visibilityState === "visible" && router.refresh();
    const relogio = setInterval(atualizar, 20_000);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [router]);

  return (
    <motion.nav layoutRoot className="ct-trilho" aria-label="Principal">
      <div className="ct-marca"><span className="ct-marca-selo"><PiggyBank aria-hidden /></span>Cofrinho</div>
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
  return (
    <header className="ct-topo">
      <h1 className="ct-titulo">{TITULOS[usePathname()]}</h1>
      <button className="ct-redondo" onClick={trocarTema} aria-label="Trocar entre tema claro e escuro"><SunMoon aria-hidden /></button>
    </header>
  );
}
