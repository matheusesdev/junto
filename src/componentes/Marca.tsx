import { NOME_MARCA, PALAVRA, POTE, type Desenho } from "@/lib/marca";

const COR = { tinta: "currentColor", acento: "var(--marca-acento, var(--ct-acento))" };

function Desenhar({ de, className, rotulo }: { de: Desenho; className?: string; rotulo?: string }) {
  return (
    <svg viewBox={de.caixa.join(" ")} className={className} role={rotulo ? "img" : undefined} aria-label={rotulo} aria-hidden={rotulo ? undefined : true}>
      {de.tracos.map((t) => <path key={t.d} d={t.d} fill="none" stroke={COR[t.tom]} strokeWidth={t.peso} strokeLinejoin="round" />)}
      {de.bolas.map((b) => <circle key={b.x} cx={b.x} cy={b.y} r={b.r} fill={COR[b.tom]} />)}
    </svg>
  );
}

export const Palavra = ({ className, muda }: { className?: string; muda?: boolean }) => <Desenhar de={PALAVRA} className={className} rotulo={muda ? undefined : NOME_MARCA} />;
export const Pote = ({ className }: { className?: string }) => <Desenhar de={POTE} className={className} />;
