"use client";

import { useState } from "react";
import { salvarAposta } from "@/app/acoes";
import { TEXTO_MAXIMO } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";

const IDEIAS = ["paga o jantar", "lava a louça por uma semana", "faz massagem no outro", "deixa o outro escolher o filme"];

export function Aposta({ premio, quem }: { premio: string | null; quem: string | null }) {
  const [aberta, setAberta] = useState(false);
  const [texto, setTexto] = useState("");
  const { fase, erro, enviar } = useEnvio();
  const abrir = () => { setTexto(premio ?? ""); setAberta(true); };
  return (
    <section className="ct-cartao cf-pilha">
      <h2 className="ct-h2">Aposta do mês</h2>
      {premio ? (
        <>
          <p className="cf-premio">Quem perder {premio}.</p>
          <p className="ct-kpi-pe">Apostado por {quem}. Vale o placar do último dia do mês.</p>
          <button type="button" className="cf-link" onClick={abrir}>Mudar a aposta</button>
        </>
      ) : (
        <>
          <p>Combinem o que acontece com quem terminar o mês atrás.</p>
          <PressButton size="lg" onClick={abrir}>Fazer a aposta</PressButton>
        </>
      )}
      <SettleModal open={aberta} onClose={() => setAberta(false)} title="Quem perder…" description="Seu par recebe um aviso com a aposta.">
        <form className="cf-form" onSubmit={async (e) => { e.preventDefault(); if (await enviar(() => salvarAposta(texto))) setAberta(false); }}>
          <div className="cf-frases" role="group" aria-label="Ideias de aposta">
            {IDEIAS.map((f) => <button key={f} type="button" aria-pressed={texto === f} onClick={() => setTexto(f)}>{f}</button>)}
          </div>
          <div className="ct-campo">
            <label htmlFor="aposta">Ou escreva a de vocês</label>
            <div className="cf-entrada"><input id="aposta" value={texto} maxLength={TEXTO_MAXIMO} autoComplete="off" autoCapitalize="none" onChange={(e) => setTexto(e.target.value)} /></div>
          </div>
          <p className="cf-erro" role="alert">{erro}</p>
          <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Apostando…" feito="Apostado!" disabled={!texto.trim()}>Apostar</PressButton>
        </form>
      </SettleModal>
    </section>
  );
}
