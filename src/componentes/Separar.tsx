"use client";

import Link from "next/link";
import { useState } from "react";
import type { Plano } from "@/lib/plano";
import type { Bolinha } from "@/lib/cartelas";
import { reais } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { EscolherBolinhas } from "./Extra";

/** Quanto a pessoa separa nesta semana para a meta ficar pronta na data. Um botão marca tudo de uma vez. */
export function Separar({ plano: p, bolinhas, marcar, lembrar }: { plano: Plano; bolinhas: Bolinha[]; marcar: (l: Bolinha[]) => void; /** Ainda não há lembrete ligado. */ lembrar: boolean }) {
  const [aberta, setAberta] = useState(false);
  if (p.alvo === 0) return <div className="cf-separar"><p><b>A sua parte da meta está completa.</b> Não falta separar nada.</p></div>;
  return (
    <div className="cf-separar">
      <p className="cf-separar-valor"><span>Sua parte desta semana</span><b className="ct-num">{reais(p.alvo)}</b></p>
      {p.guardou > 0 && <span className="cf-barra" role="progressbar" aria-label="Quanto você já guardou nesta semana" aria-valuemin={0} aria-valuemax={p.alvo} aria-valuenow={Math.min(p.alvo, p.guardou)}><i style={{ width: `${Math.min(1, p.guardou / p.alvo) * 100}%` }} /></span>}
      {p.resta === 0
        ? <p><b>Esta semana está feita!</b> Você guardou {reais(p.guardou)}.</p>
        : p.guardou > 0 && <p>Você já guardou {reais(p.guardou)}. Faltam {reais(p.resta)}.</p>}
      {p.resta > 0 && bolinhas.some((b) => !b.marcada) && <PressButton size="lg" fullWidth onClick={() => setAberta(true)}>{p.guardou ? "Guardar o que falta" : "Guardar a parte desta semana"}</PressButton>}
      {p.proximo !== null && <p className="cf-dica">{p.resta > 0 ? "Guardando tudo, a parte de " : "A parte de "}cada semana seguinte fica em {reais(p.proximo)}.</p>}
      {lembrar && (
        <>
          <p className="cf-dica">Recebe uma vez por mês? Separe o dinheiro no dia e marque aqui a parte de cada semana.</p>
          <Link href="/nos-dois#avisos" className="cf-link">Me lembrar toda semana</Link>
        </>
      )}
      <SettleModal open={aberta} onClose={() => setAberta(false)} title="Sua parte desta semana" description="Já separou o dinheiro? As bolinhas são marcadas de uma vez. Se guardou outro valor, é só mudar: a conta seguinte se ajusta.">
        <EscolherBolinhas inicial={p.resta} bolinhas={bolinhas} marcar={(l) => { setAberta(false); marcar(l); }} />
      </SettleModal>
    </div>
  );
}
