"use client";

import { ChartColumn, ChevronDown, HeartPulse, House, Inbox, Search, Star, Users } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { Pastilha, useEscolha } from "./Fatias";

const ABAS = [
  { para: "/painel", nome: "Caixa de entrada", curto: "Entrada", Icone: Inbox, cor: "azul" },
  { para: "/painel/pessoas", nome: "Pessoas", curto: "Pessoas", Icone: Users, cor: "verde" },
  { para: "/painel/uso", nome: "Uso", curto: "Uso", Icone: ChartColumn, cor: "roxo" },
  { para: "/painel/avaliacoes", nome: "Avaliações", curto: "Notas", Icone: Star, cor: "laranja" },
  { para: "/painel/saude", nome: "Saúde", curto: "Saúde", Icone: HeartPulse, cor: "rosa" },
] as const;

export function Abas({ novas, agora, alerta }: { novas: number; agora: number; alerta: boolean }) {
  const rota = usePathname();
  const aqui = ABAS.find((a) => rota.startsWith(`${a.para}/`) && a.para !== "/painel")?.para ?? rota; // a ficha de alguém fica dentro de Pessoas
  const [escolha, escolher] = useEscolha(aqui);
  const ao: Record<string, number | string | null> = { "/painel": novas || null, "/painel/pessoas": agora || null, "/painel/saude": alerta ? "!" : null };
  return (
    <motion.nav layoutRoot className="pn-abas" aria-label="Painel">
      {ABAS.map(({ para, nome, curto, Icone, cor }) => (
        <Link key={para} href={para} onNavigate={() => escolher(para)} className={escolha === para ? "is-aqui" : undefined} aria-current={aqui === para ? "page" : undefined}>
          {escolha === para && <Pastilha de="pn-aba" />}
          <Icone aria-hidden className={`is-${cor}`} /><span className="pn-largo">{nome}</span><span className="pn-curto">{curto}</span>
          {ao[para] && <em aria-label={para === "/painel" ? `${novas} novas` : para === "/painel/pessoas" ? `${agora} usando agora` : "Precisa de atenção"}>{ao[para]}</em>}
        </Link>
      ))}
      <Link href="/"><House aria-hidden className="is-marrom" /><span className="pn-largo">Abrir o Juntô</span><span className="pn-curto">Juntô</span></Link>
    </motion.nav>
  );
}

export function Buscar() {
  const campo = useRef<HTMLInputElement>(null);
  const router = useRouter(), aqui = usePathname(), busca = useSearchParams();
  const emPessoas = aqui.startsWith("/painel/pessoas");
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); campo.current?.focus(); }
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);
  return (
    <form className="pn-busca" role="search" onSubmit={(e) => {
      e.preventDefault();
      const q = campo.current!.value.trim();
      const novo = new URLSearchParams(emPessoas || aqui === "/painel" ? busca : undefined);
      novo.delete("m");
      if (q) novo.set("q", q); else novo.delete("q");
      router.push(`${emPessoas ? "/painel/pessoas" : "/painel"}?${novo}`);
    }}>
      <Search aria-hidden />
      <input ref={campo} key={`${aqui}${busca.get("q")}`} type="search" name="q" defaultValue={busca.get("q") ?? ""} placeholder={emPessoas ? "Buscar pessoas" : "Buscar mensagens"} aria-label={emPessoas ? "Buscar pessoas" : "Buscar mensagens"} enterKeyHint="search" />
      <kbd aria-hidden>⌘K</kbd>
    </form>
  );
}

/** `opcoes`: o endereço de cada escolha, já com o resto do filtro. */
export function Filtro({ atual, opcoes }: { atual: string; opcoes: { nome: string; para: string }[] }) {
  const router = useRouter();
  return (
    <label className="pn-filtro">
      <select aria-label="Tipo de mensagem" value={atual} onChange={(e) => router.push(e.target.value)}>{opcoes.map((o) => <option key={o.para} value={o.para}>{o.nome}</option>)}</select>
      <ChevronDown aria-hidden />
    </label>
  );
}

/** Busca os números de novo enquanto a tela está à vista. O que está sendo escrito não se perde. */
export function AoVivo() {
  const router = useRouter();
  useEffect(() => {
    const olhar = () => { if (document.visibilityState === "visible") router.refresh(); };
    const relogio = setInterval(olhar, 20_000);
    document.addEventListener("visibilitychange", olhar);
    return () => { clearInterval(relogio); document.removeEventListener("visibilitychange", olhar); };
  }, [router]);
  return null;
}
