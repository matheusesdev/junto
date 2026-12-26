"use client";

import { useOptimistic, useState, useTransition } from "react";
import { marcar } from "@/app/acoes";
import type { Bolinha, Cartela as Dados } from "@/lib/cartelas";
import { reais, VALORES } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { UndoToast } from "./easyui/UndoToast";

type Aviso = { chave: number; texto: string; falhou?: boolean; desfazer?: Bolinha };

export function Cartela({ dados, minha }: { dados: Dados; minha: boolean }) {
  const [bolinhas, mudar] = useOptimistic(dados.bolinhas, (lista, m: { id: string; marcada: boolean }) =>
    lista.map((b) => (b.id === m.id ? { ...b, marcada: m.marcada } : b)),
  );
  const [, iniciar] = useTransition();
  const [filtro, setFiltro] = useState<number | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [recente, setRecente] = useState<string | null>(null);
  const [paraDesmarcar, setParaDesmarcar] = useState<Bolinha | null>(null);

  const guardado = bolinhas.reduce((a, b) => a + (b.marcada ? b.valor : 0), 0);
  const avisar = (a: Omit<Aviso, "chave">) => setAviso((antes) => ({ ...a, chave: (antes?.chave ?? 0) + 1 }));

  function definir(b: Bolinha, marcada: boolean) {
    setRecente(marcada ? b.id : null);
    iniciar(async () => {
      mudar({ id: b.id, marcada });
      const ok = await marcar(b.id, marcada).catch(() => false);
      if (!ok) avisar({ texto: "Não foi salvo. Verifique a internet e toque de novo.", falhou: true });
      // A comemoração aparece no topo da página.
      else if (marcada && bolinhas.every((x) => x.marcada || x.id === b.id)) window.scrollTo({ top: 0 });
    });
  }

  function tocar(b: Bolinha) {
    if (b.marcada) return setParaDesmarcar(b);
    definir(b, true);
    avisar({ texto: `${reais(b.valor)} guardados`, desfazer: b });
  }

  function desmarcar() {
    if (!paraDesmarcar) return;
    definir(paraDesmarcar, false);
    avisar({ texto: `${reais(paraDesmarcar.valor)} desmarcados` });
    setParaDesmarcar(null);
  }

  return (
    <section className="ct-cartao is-claro">
      <h2 className="ct-h2">Cartela{dados.numero > 1 && ` nº ${dados.numero}`}</h2>
      <p className="cf-andamento ct-num">
        <span><b className="ct-acento">{reais(guardado)}</b> de {reais(dados.meta)}</span>
        <span>{Math.floor((guardado / dados.meta) * 100)}%</span>
      </p>
      <span className="cf-barra" role="progressbar" aria-label="Quanto da meta já foi guardado" aria-valuemin={0} aria-valuemax={dados.meta} aria-valuenow={guardado}>
        <i style={{ width: `${(guardado / dados.meta) * 100}%` }} />
      </span>

      <div className="cf-filtros" role="group" aria-label="Destacar bolinhas por valor">
        {VALORES.map((v) => {
          const faltam = bolinhas.filter((b) => b.valor === v && !b.marcada).length;
          return (
            <button key={v} aria-pressed={filtro === v} aria-label={`Destacar as de ${v} reais: faltam ${faltam}`} onClick={() => setFiltro(filtro === v ? null : v)}>
              <b>{v}</b>
              <span>{faltam === 0 ? "completas" : `${faltam === 1 ? "falta" : "faltam"} ${faltam}`}</span>
            </button>
          );
        })}
      </div>

      <div className="cf-grade">
        {bolinhas.map((b) => {
          const classe = `cf-bola${b.marcada ? " cheia" : ""}${b.id === recente ? " recente" : ""}${filtro && filtro !== b.valor ? " apagada" : ""}`;
          const nome = `${b.valor} reais`;
          return minha ? (
            <button key={b.id} className={classe} aria-pressed={b.marcada} aria-label={nome} onClick={() => tocar(b)}>{b.valor}</button>
          ) : (
            <span key={b.id} className={classe} role="img" aria-label={`${nome}, ${b.marcada ? "guardados" : "em aberto"}`}>{b.valor}</span>
          );
        })}
      </div>

      {aviso && (
        <UndoToast
          key={aviso.chave}
          title={aviso.texto}
          variant={aviso.falhou ? "error" : "success"}
          duration={6000}
          restoredMessage="Desmarcado"
          onUndo={aviso.desfazer && (() => definir(aviso.desfazer!, false))}
        />
      )}
      <SettleModal
        open={paraDesmarcar !== null}
        onClose={() => setParaDesmarcar(null)}
        size="sm"
        title={`Desmarcar ${reais(paraDesmarcar?.valor ?? 0)}?`}
        description="O valor sai do seu total e do ranking."
        footer={
          <>
            <PressButton size="lg" variant="outline" className="px-5" onClick={() => setParaDesmarcar(null)}>Manter</PressButton>
            <PressButton size="lg" className="px-5" onClick={desmarcar}>Desmarcar</PressButton>
          </>
        }
      />
    </section>
  );
}
