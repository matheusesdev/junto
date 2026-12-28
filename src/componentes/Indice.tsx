"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

/** Só no computador: o índice de Nós dois, que marca a parte que está na tela. */
export function Indice({ grupos }: { grupos: [id: string, nome: string][][] }) {
  const [atual, setAtual] = useState(grupos[0][0]?.[0]);
  useEffect(() => {
    const partes = grupos.flat().flatMap(([id]) => document.getElementById(id) ?? []);
    const olhar = () => {
      const noFim = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
      const passou = partes.filter((p) => p.getBoundingClientRect().top < 160);
      // No fim da página as últimas partes não chegam ao topo: vale a que a pessoa pediu, se estiver à vista.
      const pedida = noFim && partes.find((p) => `#${p.id}` === location.hash && p.getBoundingClientRect().top < innerHeight && p.getBoundingClientRect().bottom > 72);
      setAtual((pedida || (noFim && scrollY > 0 ? partes : passou).at(-1))?.id ?? partes[0]?.id);
    };
    olhar();
    addEventListener("scroll", olhar, { passive: true });
    return () => removeEventListener("scroll", olhar);
  }, [grupos]);
  return (
    <nav className="cf-indice cf-so-site" aria-label="Partes de Nós dois">
      {grupos.map((g, i) => <ul key={i}>{g.map(([id, nome]) => <li key={id}><a href={`#${id}`} aria-current={id === atual ? "true" : undefined}>{nome}</a></li>)}</ul>)}
    </nav>
  );
}

/** Mês e pessoa ficam no endereço: voltar no navegador desfaz o filtro. */
export function Filtro({ mes, quem, meses, nomes }: { mes: string | null; quem: number | null; meses: [string, string][]; nomes: [string, string] }) {
  const router = useRouter();
  const ir = (m: string, q: string) => {
    const p = new URLSearchParams({ ...(m && { mes: m }), ...(q && { quem: q }) }).toString();
    router.push(`/nos-dois${p && `?${p}`}`, { scroll: false });
  };
  return (
    <div className="cf-filtro">
      <select aria-label="Mês" value={mes ?? ""} onChange={(e) => ir(e.target.value, String(quem ?? ""))}>
        <option value="">Mais recentes</option>
        {meses.map(([m, nome]) => <option key={m} value={m}>{nome}</option>)}
      </select>
      <select aria-label="De quem" value={quem ?? ""} onChange={(e) => ir(mes ?? "", e.target.value)}>
        <option value="">Os dois</option>
        {nomes.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
      </select>
    </div>
  );
}
