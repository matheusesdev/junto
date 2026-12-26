"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

const ABAS = [
  { href: "/", nome: "Minha cartela", icone: <><circle cx="7" cy="7" r="3.2" fill="currentColor" /><circle cx="17" cy="7" r="3.2" /><circle cx="7" cy="17" r="3.2" /><circle cx="17" cy="17" r="3.2" fill="currentColor" /></> },
  { href: "/nos-dois", nome: "Nós dois", icone: <><circle cx="9" cy="12" r="6" /><circle cx="15" cy="12" r="6" /></> },
  { href: "/ranking", nome: "Ranking", icone: <path d="M4 20v-7h5v7M9 20V5h6v15M15 20v-10h5v10M3 20h18" /> },
];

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
    <nav className="abas" aria-label="Principal">
      {ABAS.map((a) => (
        <Link key={a.href} href={a.href} aria-current={(a.href === "/" ? caminho === "/" : caminho.startsWith(a.href)) ? "page" : undefined}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>{a.icone}</svg>
          {a.nome}
        </Link>
      ))}
    </nav>
  );
}
