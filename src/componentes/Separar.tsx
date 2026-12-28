"use client";

import Link from "next/link";
import { useState } from "react";
import { salvarRitmo } from "@/app/acoes";
import type { Bolinha } from "@/lib/cartelas";
import { reais } from "@/lib/regras";
import { POR, type Plano, type Ritmo } from "@/lib/ritmo";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { EscolherBolinhas } from "./Extra";
import { useEnvio } from "./useEnvio";

/** De quanto em quanto tempo o casal separa o dinheiro. */
export function EscolherRitmo({ atual, mudar }: { atual: Ritmo; mudar: (r: Ritmo) => void }) {
  return (
    <div className="cf-escolha cf-ritmo" role="group" aria-label="De quanto em quanto tempo vocês guardam">
      {(["semana", "mes"] as const).map((r) => <button key={r} type="button" aria-pressed={atual === r} onClick={() => { if (r !== atual) mudar(r); }}>{r === "mes" ? "Por mês" : "Por semana"}</button>)}
    </div>
  );
}

/** Quanto a pessoa separa neste mês, ou nesta semana, para a meta ficar pronta na data. Um botão marca tudo de uma vez. */
export function Separar({ plano: p, bolinhas, marcar, lembrar, par }: { par: string | null; plano: Plano; bolinhas: Bolinha[]; marcar: (l: Bolinha[]) => void; /** Ainda não há lembrete ligado. */ lembrar: boolean }) {
  const [aberta, setAberta] = useState<"guardar" | "trocar" | null>(null);
  const { fase, erro, setErro, enviar } = useEnvio();
  const mensal = p.ritmo === "mes";
  const [no, doPeriodo] = mensal ? [`em ${p.periodo.toLowerCase()}`, `de ${p.periodo.toLowerCase()}`] : ["nesta semana", "desta semana"];
  const outro: Ritmo = mensal ? "semana" : "mes";
  const temBolinha = bolinhas.some((b) => !b.marcada);
  return (
    <div className="cf-separar">
      {p.depois ? (
        <p>A partir de {p.depois}, separe <b>{reais(p.alvo)}</b> por mês. O que guardar antes já diminui essa conta.</p>
      ) : p.alvo === 0 ? (
        <p><b>A sua parte da meta está completa.</b> Não falta separar nada.</p>
      ) : (
        <>
          <p className="cf-separar-valor"><span>Sua parte {doPeriodo}</span><b className="ct-num">{reais(p.alvo)}</b></p>
          {p.guardou > 0 && <span className="cf-barra" role="progressbar" aria-label={`Quanto você já guardou ${no}`} aria-valuemin={0} aria-valuemax={p.alvo} aria-valuenow={Math.min(p.alvo, p.guardou)}><i style={{ width: `${Math.min(1, p.guardou / p.alvo) * 100}%` }} /></span>}
          {p.resta === 0
            ? <p><b>{mensal ? `${p.periodo} está feito!` : "Esta semana está feita!"}</b> Você guardou {reais(p.guardou)}.</p>
            : p.guardou > 0 && <p>Você já guardou {reais(p.guardou)}. Faltam {reais(p.resta)}.</p>}
          {p.resta > 0 && temBolinha && <PressButton size="lg" fullWidth onClick={() => setAberta("guardar")}>{p.guardou ? "Guardar o que falta" : `Guardar a parte ${doPeriodo}`}</PressButton>}
          {p.proximo && <p className="cf-dica">{p.resta > 0 ? "Guardando tudo, a parte de " : "A parte de "}{mensal ? p.proximo.nome : "cada semana seguinte"} fica em {reais(p.proximo.valor)}.</p>}
        </>
      )}
      {mensal && lembrar && <Link href="/nos-dois#avisos" className="cf-link">Me lembrar todo mês</Link>}
      <button type="button" className="cf-link" onClick={() => { setErro(null); setAberta("trocar"); }}>{mensal ? "Voltar a guardar por semana" : "Preferimos guardar por mês"}</button>
      <SettleModal open={aberta === "guardar"} onClose={() => setAberta(null)} title={`Sua parte ${doPeriodo}`} description="Já separou o dinheiro? As bolinhas são marcadas de uma vez. Se guardou outro valor, é só mudar: a conta seguinte se ajusta.">
        <EscolherBolinhas inicial={p.resta} bolinhas={bolinhas} marcar={(l) => { setAberta(null); marcar(l); }} />
      </SettleModal>
      <SettleModal open={aberta === "trocar"} onClose={() => setAberta(null)} title={mensal ? "Guardar por semana?" : "Guardar por mês?"}
        description={`${mensal ? "O Juntô volta a dizer quanto cada um guarda por semana, e o desafio da semana volta." : "O Juntô passa a dizer quanto cada um separa no mês. É bom para quem recebe uma vez por mês."} Vale para os dois${par ? `, e ${par} recebe um aviso` : ""}.`}>
        <form className="cf-form" onSubmit={async (e) => { e.preventDefault(); if (await enviar(() => salvarRitmo(outro), `Agora vocês guardam ${POR[outro]}`)) setAberta(null); }}>
          <p className="cf-erro" role="alert">{erro}</p>
          <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Mudando…">{mensal ? "Guardar por semana" : "Guardar por mês"}</PressButton>
        </form>
      </SettleModal>
    </div>
  );
}
