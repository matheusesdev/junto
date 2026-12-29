"use client";

import { useState, type CSSProperties } from "react";
import { reais } from "@/lib/regras";

const DOIS = [
  { nome: "Louise", meta: 1000, passo: 10, comeco: 150 },
  { nome: "Matheus", meta: 5000, passo: 50, comeco: 500 },
];

/** A regra do placar na mão de quem visita: vale a parte da própria meta, e não os reais. */
export function Justo() {
  const [valores, setValores] = useState(DOIS.map((d) => d.comeco));
  const partes = DOIS.map((d, i) => Math.round((valores[i] / d.meta) * 1000) / 10);
  const frente = partes[0] === partes[1] ? null : partes[0] > partes[1] ? 0 : 1;
  return (
    <div className="cv-justo-jogo">
      {DOIS.map((d, i) => (
        <div key={d.nome} className={`cv-lado${frente === i ? " is-frente" : ""}`} style={{ "--v": valores[i] / d.meta } as CSSProperties}>
          <label htmlFor={`justo-${i}`}><b>{d.nome}</b> guardou {reais(valores[i])} de {reais(d.meta)}</label>
          <output htmlFor={`justo-${i}`}>{partes[i].toLocaleString("pt-BR")}%</output>
          <input id={`justo-${i}`} type="range" min={0} max={d.meta} step={d.passo} value={valores[i]} onChange={(e) => setValores((v) => v.map((x, k) => (k === i ? Number(e.target.value) : x)))} />
        </div>
      ))}
      <p aria-live="polite">{frente === null ? "Empate. Ninguém leva o ponto." : `${DOIS[frente].nome} está na frente.`}</p>
    </div>
  );
}
