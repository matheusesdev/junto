import { useId, type ReactNode } from "react";

export type Humor = "pedindo" | "feliz" | "triste" | "piscando";
const CREME = "#fff8ee", TINTA = "#1f1b16";
const CHAPEU = "M206 158L306 84L406 158";
/** O chapéu acompanha o humor: sobe na alegria e escorrega na tristeza. */
const JEITO: Record<Humor, string> = { pedindo: "rotate(7 306 110)", piscando: "rotate(7 306 110)", feliz: "translate(0 -10) rotate(5 306 110)", triste: "translate(0 14) rotate(-14 306 110)" };

const Traco = ({ d, peso = 17 }: { d: string; peso?: number }) => <path d={d} fill="none" stroke={CREME} strokeWidth={peso} strokeLinecap="round" />;
const Bochechas = () => <g fill="#ffc796" opacity=".55"><ellipse cx="150" cy="398" rx="38" ry="22" /><ellipse cx="462" cy="398" rx="38" ry="22" /></g>;
function Olho({ x, triste = false }: { x: number; triste?: boolean }) {
  const r = triste ? 56 : 60, y = triste ? 336 : 322;
  return (
    <>
      <ellipse cx={x} cy="318" rx={r} ry={r * 1.16} fill={CREME} />
      <circle cx={x + 6} cy={y} r={r * 0.62} fill={TINTA} />
      <circle cx={x - 4} cy={y - r * 0.26} r={r * 0.2} fill="#fff" />
      <circle cx={x + 18} cy={y + r * 0.24} r={r * 0.09} fill="#fff" />
    </>
  );
}
const arco = (x: number) => `M${x - 46} 334q46-66 92 0`;

const ROSTOS: Record<Humor, ReactNode> = {
  pedindo: (
    <>
      <g className="cf-olhos"><Olho x={214} /><Olho x={398} /></g>
      {/* Só o estilo da página mostra os olhos fechados, no instante da piscada */}
      <g className="cf-olhos-fechados" opacity="0"><Traco d="M168 322q46 26 92 0M352 322q46 26 92 0" /></g>
      <Traco d="M284 424q22 20 44 0" /><Bochechas />
    </>
  ),
  piscando: <><Olho x={214} /><Traco d={arco(398)} peso={22} /><Traco d="M262 416q50 50 104-6" /><Bochechas /></>,
  feliz: (
    <>
      <Traco d={arco(214)} peso={22} /><Traco d={arco(398)} peso={22} />
      <path d="M234 394h144c4 62-30 96-72 96s-76-34-72-96Z" fill={TINTA} stroke={TINTA} strokeWidth="10" strokeLinejoin="round" />
      <path d="M262 462c12-22 76-22 88 0-10 18-26 26-44 26s-34-8-44-26Z" fill="#e8795a" /><Bochechas />
    </>
  ),
  triste: (
    <>
      <Olho x={214} triste /><Olho x={398} triste />
      <Traco d="M160 244q36-34 78-34M452 244q-36-34-78-34M276 446q30-28 60 0" />
      <path d="M168 392c22 28 26 40 26 50a26 26 0 0 1-52 0c0-10 4-22 26-50Z" fill="#a9d6e8" />
    </>
  ),
};

/** O mascote: a bolinha do pote, com o acento do "ô" de chapéu. O contorno claro o destaca sobre cobre e sobre preto. */
export function Carinha({ humor = "pedindo" }: { humor?: Humor }) {
  const id = useId();
  return (
    <svg viewBox="-24 0 660 660" aria-hidden>
      <defs>
        <radialGradient id={`${id}corpo`} gradientUnits="userSpaceOnUse" cx="230" cy="220" r="400"><stop offset="0" stopColor="#eba154" /><stop offset=".5" stopColor="#c67a2f" /><stop offset="1" stopColor="#8f5019" /></radialGradient>
        <filter id={`${id}borrao`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="16" /></filter>
        <clipPath id={`${id}recorte`}><circle cx="306" cy="352" r="240" /></clipPath>
      </defs>
      <ellipse cx="306" cy="602" rx={humor === "feliz" ? 150 : 190} ry="20" fill="#3a2008" opacity=".28" filter={`url(#${id}borrao)`} />
      <circle cx="306" cy="352" r="252" fill={CREME} />
      <path d={CHAPEU} transform={JEITO[humor]} fill="none" stroke={CREME} strokeWidth="80" />
      <circle cx="306" cy="352" r="240" fill={`url(#${id}corpo)`} />
      <g clipPath={`url(#${id}recorte)`}><ellipse cx="186" cy="188" rx="80" ry="40" fill="#fff" opacity=".42" transform="rotate(-36 186 188)" filter={`url(#${id}borrao)`} /></g>
      {ROSTOS[humor]}
      <path d={CHAPEU} transform={JEITO[humor]} fill="none" stroke={TINTA} strokeWidth="56" />
    </svg>
  );
}
