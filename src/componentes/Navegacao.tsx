"use client";

import { LayoutGrid, PiggyBank, SunMoon, Trophy, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const ABAS = [
  { href: "/", nome: "Cartela", Icone: LayoutGrid },
  { href: "/nos-dois", nome: "Nós dois", Icone: UsersRound },
  { href: "/ranking", nome: "Ranking", Icone: Trophy },
];
const TITULOS: Record<string, string> = { "/": "Minha cartela", "/nos-dois": "Nós dois", "/nos-dois/cartela": "Cartela do par", "/ranking": "Ranking" };

export function Navegacao() {
  const caminho = usePathname();
  const router = useRouter();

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
    <nav className="ct-trilho is-cheio" aria-label="Principal">
      <div className="ct-marca"><span className="ct-marca-selo"><PiggyBank aria-hidden /></span>Cofrinho</div>
      {ABAS.map(({ href, nome, Icone }) => (
        <Link key={href} href={href} aria-current={(href === "/" ? caminho === "/" : caminho.startsWith(href)) ? "page" : undefined}>
          <Icone aria-hidden />
          {nome}
        </Link>
      ))}
    </nav>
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
