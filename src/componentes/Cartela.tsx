"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { marcar } from "@/app/acoes";
import type { Bolinha, Cartela as Dados } from "@/lib/cartelas";
import { reais, VALORES } from "@/lib/regras";

type Aviso = { texto: string; desfazer?: Bolinha };

export function Cartela({ dados, minha }: { dados: Dados; minha: boolean }) {
  const [bolinhas, mudar] = useOptimistic(dados.bolinhas, (lista, m: { id: string; marcada: boolean }) =>
    lista.map((b) => (b.id === m.id ? { ...b, marcada: m.marcada } : b)),
  );
  const [, iniciar] = useTransition();
  const [filtro, setFiltro] = useState<number | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const [recente, setRecente] = useState<string | null>(null);
  const [paraDesmarcar, setParaDesmarcar] = useState<Bolinha | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);

  const guardado = bolinhas.reduce((a, b) => a + (b.marcada ? b.valor : 0), 0);
  const porcento = Math.floor((guardado / dados.meta) * 100);

  function definir(b: Bolinha, marcada: boolean) {
    setRecente(marcada ? b.id : null);
    iniciar(async () => {
      mudar({ id: b.id, marcada });
      setAviso(marcada ? { texto: `${reais(b.valor)} guardados`, desfazer: b } : { texto: `${reais(b.valor)} desmarcados` });
      const ok = await marcar(b.id, marcada).catch(() => false);
      if (!ok) setAviso({ texto: "Não foi salvo. Verifique a internet e toque de novo." });
      // A comemoração aparece no topo da página.
      else if (marcada && bolinhas.every((x) => x.marcada || x.id === b.id)) window.scrollTo({ top: 0 });
    });
  }

  function tocar(b: Bolinha) {
    if (!b.marcada) return definir(b, true);
    setParaDesmarcar(b);
    dialogo.current?.showModal();
  }

  return (
    <section className="cartela">
      <div className="progresso">
        <p><strong>{reais(guardado)}</strong> de {reais(dados.meta)}</p>
        <p>{porcento}%</p>
        <progress value={guardado} max={dados.meta} aria-label="Quanto da meta já foi guardado" />
      </div>

      <div className="filtros" role="group" aria-label="Destacar bolinhas por valor">
        {VALORES.map((v) => {
          const faltam = bolinhas.filter((b) => b.valor === v && !b.marcada).length;
          return (
            <button key={v} className={`filtro v${v}`} aria-pressed={filtro === v} aria-label={`Destacar as de ${v} reais: faltam ${faltam}`} onClick={() => setFiltro(filtro === v ? null : v)}>
              <b>{v}</b>
              <span>{faltam === 0 ? "completas" : `${faltam === 1 ? "falta" : "faltam"} ${faltam}`}</span>
            </button>
          );
        })}
      </div>

      <div className="grade">
        {bolinhas.map((b) => {
          const classe = `bola v${b.valor}${b.marcada ? " cheia" : ""}${b.id === recente ? " recente" : ""}${filtro && filtro !== b.valor ? " apagada" : ""}`;
          const nome = `${b.valor} reais`;
          return minha ? (
            <button key={b.id} className={classe} aria-pressed={b.marcada} aria-label={nome} onClick={() => tocar(b)}>{b.valor}</button>
          ) : (
            <span key={b.id} className={classe} role="img" aria-label={`${nome}, ${b.marcada ? "guardados" : "em aberto"}`}>{b.valor}</span>
          );
        })}
      </div>

      {minha && (
        <>
          <div className="aviso" role="status" data-aberto={aviso !== null}>
            {aviso && <span>{aviso.texto}</span>}
            {aviso?.desfazer && <button onClick={() => definir(aviso.desfazer!, false)}>Desfazer</button>}
          </div>
          <dialog ref={dialogo} aria-labelledby="desmarcar-titulo">
            <h2 id="desmarcar-titulo">Desmarcar {reais(paraDesmarcar?.valor ?? 0)}?</h2>
            <p>O valor sai do seu total e do ranking.</p>
            <div className="acoes">
              <button className="botao claro" onClick={() => dialogo.current?.close()}>Manter</button>
              <button className="botao" onClick={() => { dialogo.current?.close(); if (paraDesmarcar) definir(paraDesmarcar, false); }}>Desmarcar</button>
            </div>
          </dialog>
        </>
      )}
    </section>
  );
}
