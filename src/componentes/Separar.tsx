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

/** De quanto em quanto tempo a pessoa separa o dinheiro. */
export function EscolherRitmo({ atual, mudar, parado }: { atual: Ritmo; mudar: (r: Ritmo) => void; parado?: boolean }) {
  return (
    <div className="cf-escolha cf-ritmo" role="group" aria-label="De quanto em quanto tempo você guarda">
      {(["semana", "mes"] as const).map((r) => <button key={r} type="button" aria-pressed={atual === r} disabled={parado} onClick={() => { if (r !== atual) mudar(r); }}>{r === "mes" ? "Por mês" : "Por semana"}</button>)}
    </div>
  );
}

/** Quanto a pessoa separa neste mês, ou nesta semana, para a meta ficar pronta na data. Um botão marca tudo de uma vez. */
export function Separar({ plano: p, bolinhas, marcar, lembrar }: { plano: Plano; bolinhas: Bolinha[]; marcar: (l: Bolinha[]) => void; /** Ainda não há lembrete ligado. */ lembrar: boolean }) {
  const [aberta, setAberta] = useState(false);
  const { enviando, erro, enviar } = useEnvio();
  const mensal = p.ritmo === "mes";
  const [no, doPeriodo] = mensal ? [`em ${p.periodo.toLowerCase()}`, `de ${p.periodo.toLowerCase()}`] : ["nesta semana", "desta semana"];
  const temBolinha = bolinhas.some((b) => !b.marcada);
  return (
    <div className="cf-separar">
      <EscolherRitmo atual={p.ritmo} parado={enviando} mudar={(r) => enviar(() => salvarRitmo(r), `Agora a sua conta é ${POR[r]}`)} />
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
          {p.resta > 0 && temBolinha && <PressButton size="lg" fullWidth onClick={() => setAberta(true)}>{p.guardou ? "Guardar o que falta" : `Guardar a parte ${doPeriodo}`}</PressButton>}
          {p.proximo && <p className="cf-dica">{p.resta > 0 ? "Guardando tudo, a parte de " : "A parte de "}{mensal ? p.proximo.nome : "cada semana seguinte"} fica em {reais(p.proximo.valor)}.</p>}
        </>
      )}
      {mensal && lembrar && <Link href="/nos-dois#avisos" className="cf-link">Me lembrar todo mês</Link>}
      <p className="cf-erro" role="alert">{erro}</p>
      <SettleModal open={aberta} onClose={() => setAberta(false)} title={`Sua parte ${doPeriodo}`} description="Já separou o dinheiro? As bolinhas são marcadas de uma vez. Se guardou outro valor, é só mudar: a conta seguinte se ajusta.">
        <EscolherBolinhas inicial={p.resta} bolinhas={bolinhas} marcar={(l) => { setAberta(false); marcar(l); }} />
      </SettleModal>
    </div>
  );
}
