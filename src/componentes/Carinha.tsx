import { useId, type ReactNode } from "react";

export type Humor = "pedindo" | "feliz" | "triste" | "piscando";

/** As formas do passarinho. O PDF desenha com as mesmas (src/pdf/Relatorio.tsx). */
export const PASSARO = {
  tinta: "#2b2420", contorno: "#fff8ee", asa: "#279b67", cauda: "#2790c9", pe: "#f08a3c", topete: "#ff8f5a", barriga: "#eaf8d6", bico: "#ff6a4d", boca: "#c2452f", bochecha: "#ff7a7a",
  penas: [["0", "#ff8f5a"], ["0.42", "#ffb84d"], ["0.62", "#7ed08a"], ["1", "#35b57a"]],
  corpo: "M200 58C280 58 318 126 318 212C318 306 272 356 200 356C128 356 82 306 82 212C82 126 120 58 200 58Z",
  tufo: "M186 62C182 40 196 28 206 24C206 38 214 42 222 40C218 50 214 56 212 62Z",
  rabo: "M262 316L330 368L304 376L236 350Z",
  pes: "M160 350v22M144 374h32M226 350v22M210 374h32",
  peito: "M200 238C246 238 262 270 262 300C262 334 236 350 200 350C164 350 138 334 138 300C138 270 154 238 200 238Z",
  asaAberta: ["M92 230C52 214 30 176 34 138C70 146 104 172 116 212Z", "M308 230C348 214 370 176 366 138C330 146 296 172 284 212Z"],
  asaFechada: ["M90 216C78 268 92 310 124 330C134 292 122 246 90 216Z", "M310 216C322 268 308 310 276 330C266 292 278 246 310 216Z"],
  bicoFechado: "M174 188q26-24 52 0q-6 30-26 42q-20-12-26-42Z",
  bicoAberto: ["M172 192h56l-28 50Z", "M168 190q32-28 64 0q-14 22-32 24q-18-2-32-24Z"],
  olhos: [152, 248],
  sorriso: (x: number) => `M${x - 21} 168q21-32 42 0`,
} as const;
const P = PASSARO;

const Traco = ({ d, peso = 9 }: { d: string; peso?: number }) => <path d={d} fill="none" stroke={P.tinta} strokeWidth={peso} strokeLinecap="round" />;
function Pupila({ x, y = 160 }: { x: number; y?: number }) {
  return (
    <>
      <ellipse cx={x} cy={y} rx="19" ry="23" fill={P.tinta} />
      <circle cx={x - 6} cy={y - 8.5} r="7" fill="#fff" />
      <circle cx={x + 6.5} cy={y + 8.5} r="3.2" fill="#fff" />
    </>
  );
}

const OLHARES: Record<Humor, ReactNode> = {
  pedindo: (
    <>
      <g className="cf-olhos"><Pupila x={156} /><Pupila x={244} /></g>
      {/* Só o estilo da página mostra os olhos fechados, no instante da piscada */}
      <g className="cf-olhos-fechados" opacity="0"><Traco d="M131 158q21 18 42 0M227 158q21 18 42 0" /></g>
    </>
  ),
  piscando: <><Pupila x={156} /><Traco d={P.sorriso(248)} /></>,
  feliz: <><Traco d={P.sorriso(152)} /><Traco d={P.sorriso(248)} /></>,
  triste: (
    <>
      <Pupila x={156} y={166} /><Pupila x={244} y={166} />
      <Traco d="M122 112l34-14M278 112l-34-14" peso={8} />
      <path d="M292 178c12 17 14 23 14 29a14 14 0 0 1-28 0c0-6 2-12 14-29Z" fill="#6cc3ee" />
    </>
  ),
};

/** O mascote: um agapornis, o passarinho "inseparável", que vive em casal. O contorno claro o destaca sobre cobre e sobre preto. */
export function Carinha({ humor = "pedindo" }: { humor?: Humor }) {
  const id = useId();
  const feliz = humor === "feliz";
  const asas = [feliz ? P.asaAberta[0] : P.asaFechada[0], feliz || humor === "piscando" ? P.asaAberta[1] : P.asaFechada[1]];
  return (
    <svg viewBox="8 12 384 384" aria-hidden>
      <defs><linearGradient id={`${id}penas`} x1="0" y1="0" x2="0" y2="1">{P.penas.map(([onde, cor]) => <stop key={onde} offset={onde} stopColor={cor} />)}</linearGradient></defs>
      <ellipse cx="200" cy="380" rx={feliz ? 82 : 98} ry="9" fill="#000" opacity=".14" />
      <g fill={P.contorno} stroke={P.contorno} strokeWidth="14" strokeLinejoin="round"><path d={P.rabo} /><path d={P.tufo} /><path d={P.corpo} /></g>
      <path d={P.rabo} fill={P.cauda} />
      <path d={P.pes} stroke={P.pe} strokeWidth="11" strokeLinecap="round" />
      <path d={P.corpo} fill={`url(#${id}penas)`} />
      <path d={P.tufo} fill={P.topete} />
      <path d={P.peito} fill={P.barriga} opacity=".9" />
      <g fill={P.bochecha} opacity=".55"><ellipse cx="112" cy="204" rx="17" ry="11" />{humor !== "triste" && <ellipse cx="288" cy="204" rx="17" ry="11" />}</g>
      {asas.map((d, i) => (
        <g key={i} className={feliz || (i === 1 && humor === "piscando") ? `cf-asa cf-asa-${i}` : undefined}>
          <path d={d} fill={P.asa} stroke={d === P.asaFechada[i] ? undefined : P.contorno} strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" />
        </g>
      ))}
      {P.olhos.map((x) => <circle key={x} cx={x} cy="158" r="38" fill="#fff" />)}
      {OLHARES[humor]}
      {feliz
        ? <><path d={P.bicoAberto[0]} fill={P.boca} stroke={P.boca} strokeWidth="8" strokeLinejoin="round" /><path d={P.bicoAberto[1]} fill={P.bico} /></>
        : <><path d={P.bicoFechado} fill={P.bico} /><path d="M184 190q8-9 18-9" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".6" /></>}
    </svg>
  );
}
