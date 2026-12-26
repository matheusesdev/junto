import type { Trofeu } from "@/lib/trofeus";
import { iconeDo } from "./icones";

/** A taça da estante. Sem ganhar, fica só o contorno. */
export function Tacinha({ trofeu: t }: { trofeu: Pick<Trofeu, "chave" | "nivel" | "ganhou"> }) {
  const Icone = iconeDo(t.chave);
  const tem = t.ganhou;
  return (
    <span className={`cf-taca is-${t.nivel}${tem ? "" : " is-falta"}`} aria-hidden>
      <svg viewBox="0 0 80 80">
        {t.nivel !== "bronze" && <path className="alca" d="M20 14H11c-4 0-6 3-5 8 1 8 7 14 16 16M60 14h9c4 0 6 3 5 8-1 8-7 14-16 16" />}
        <path className="corpo" d="M16 8h48c1 0 2 1 2 2 0 21-7 37-20 41v7c0 3 8 3 9 8H25c1-5 9-5 9-8v-7C21 47 14 31 14 10c0-1 1-2 2-2Z" />
        <path className="pe" d="M21 66h38c2 0 3 1 3 3v5H18v-5c0-2 1-3 3-3Z" />
        {tem && <path className="luz" d="M20 13c1 12 4 21 9 27" />}
      </svg>
      <Icone />
    </span>
  );
}
