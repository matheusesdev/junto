"use client";

import { Lock, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const PESSOAL = "/minha-meta";

/** Troca entre a meta do casal e a pessoal. Fica no mesmo lugar nas duas telas, e cada lado diz quem vê. */
export function Chave({ temPar }: { temPar: boolean }) {
  const caminho = usePathname();
  if (caminho !== "/" && caminho !== PESSOAL) return null;
  return (
    <nav className="cf-chave" aria-label="Qual meta">
      <Link href="/" aria-current={caminho === "/" ? "page" : undefined}><UsersRound aria-hidden /><span><b>Meta do casal</b><small>{temPar ? "Vocês dois veem" : "Para vocês dois"}</small></span></Link>
      <Link href={PESSOAL} className="cf-pessoal" aria-current={caminho === PESSOAL ? "page" : undefined}><Lock aria-hidden /><span><b>Minha meta</b><small>Só você vê</small></span></Link>
    </nav>
  );
}

/** O pote e o mascote são do casal: somem na meta pessoal. */
export function SoDoCasal({ children }: { children: ReactNode }) {
  return usePathname() === PESSOAL ? null : children;
}
