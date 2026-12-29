"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { marcar, marcarMinhas, marcarVarias } from "@/app/acoes";
import type { Bolinha, Cartela as Dados } from "@/lib/cartelas";
import { reais, VALORES } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { UndoToast } from "./easyui/UndoToast";
import { Extra } from "./Extra";
import { usePiscadas } from "./piscadas";
import { Separar } from "./Separar";
import { motivo } from "./useEnvio";
import type { Plano } from "@/lib/plano";
import { avisarPote as avisarOPote, type Recado } from "./pote/avisos";

const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** As vizinhas se afastam um pouco de onde a bolinha saiu, como água. */
function ondular(grade: HTMLElement, origem: HTMLElement) {
  if (calmo()) return;
  const o = origem.getBoundingClientRect();
  const alcance = o.width * 3;
  for (const el of grade.children) {
    if (el === origem) continue;
    const r = el.getBoundingClientRect();
    const dx = r.left - o.left, dy = r.top - o.top;
    const d = Math.hypot(dx, dy);
    if (d > alcance) continue;
    const forca = 7 * (1 - d / alcance);
    el.animate([{ transform: "none" }, { transform: `translate(${(dx / d) * forca}px, ${(dy / d) * forca}px)`, offset: 0.35 }, { transform: "none" }], { duration: 380, delay: d * 0.5, easing: "cubic-bezier(.23,1,.32,1)" });
  }
}

/** O ovo balança enquanto o filhote nasce. */
function chocar(el: HTMLElement) {
  if (calmo()) return;
  el.animate([{ transform: "none" }, { transform: "rotate(-13deg) scale(1.08)" }, { transform: "rotate(11deg) scale(1.14)" }, { transform: "rotate(-5deg) scale(1.05)" }, { transform: "none" }], { duration: 460, easing: "ease-out" });
}

/** As escolhidas dão um pulinho, uma atrás da outra. */
function saltar(grade: HTMLElement, quais: string) {
  if (calmo()) return;
  const alvos = [...grade.children].filter((e) => e.matches(quais));
  alvos.forEach((el, i) =>
    el.animate([{ transform: "none" }, { transform: "translateY(-9px)", offset: 0.4 }, { transform: "none" }], { duration: 340, delay: (i / alvos.length) * 260, easing: "cubic-bezier(.23,1,.32,1)" }),
  );
}

/** Marcos da cartela que esta bolinha acabou de cruzar. */
function marco(antes: number, depois: number, meta: number) {
  if (depois >= meta) return "Cartela completa!";
  for (const [parte, nome] of [[0.75, "Faltam só 25%."], [0.5, "Metade da cartela."], [0.25, "Um quarto da cartela."]] as const)
    if (antes < meta * parte && depois >= meta * parte) return nome;
  return undefined;
}

type Aviso = { chave: number; texto: string; detalhe?: string; falhou?: boolean; desfazer?: Bolinha[] };

/** `pessoal`: a da meta que só a pessoa vê. É a mesma cartela, mas salva em outro lugar e não conversa com o pote. */
export function Cartela({ dados, minha, previsao, parte, pessoal, plano, lembrar = false }: { plano?: Plano | null; lembrar?: boolean; dados: Dados; minha: boolean; previsao?: string | null; parte?: ReactNode; pessoal?: boolean }) {
  const avisarPote = (r: Recado) => { if (!pessoal) avisarOPote(r); };
  const salvar = (ids: string[], marcada: boolean) => (pessoal ? marcarMinhas(ids, marcada) : ids.length === 1 ? marcar(ids[0], marcada) : marcarVarias(ids, marcada));
  const [bolinhas, mudar] = useOptimistic(dados.bolinhas, (lista, m: { ids: string[]; marcada: boolean }) =>
    lista.map((b) => (m.ids.includes(b.id) ? { ...b, marcada: m.marcada } : b)),
  );
  const [, iniciar] = useTransition();
  const [filtro, setFiltro] = useState<number | null>(null);
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const grade = useRef<HTMLDivElement>(null);
  usePiscadas(grade);
  const [paraDesmarcar, setParaDesmarcar] = useState<Bolinha | null>(null);

  const guardado = bolinhas.reduce((a, b) => a + (b.marcada ? b.valor : 0), 0);
  const avisar = (a: Omit<Aviso, "chave">) => setAviso((antes) => ({ ...a, chave: (antes?.chave ?? 0) + 1 }));

  // No computador, "Guardar dinheiro" no menu chama as bolinhas que faltam.
  useEffect(() => {
    if (!minha || pessoal || !matchMedia("(min-width: 1080px)").matches) return;
    let relogio: ReturnType<typeof setTimeout> | undefined;
    const chamar = () => { clearTimeout(relogio); relogio = setTimeout(() => { if (grade.current) saltar(grade.current, ".cf-bola:not(.cheia)"); }, 260); };
    const clicou = (e: Event) => { if (e.target instanceof Element && e.target.closest(".cf-guardar")) chamar(); };
    if (location.hash === "#cartela") chamar();
    document.addEventListener("click", clicou);
    return () => { clearTimeout(relogio); document.removeEventListener("click", clicou); };
  }, [minha, pessoal]);

  /** Antes do clique, a barra já mostra até onde esta bolinha leva. Só o computador desenha isto (site.css). */
  function ensaiar(alvo: EventTarget | null) {
    const b = minha && alvo instanceof HTMLElement ? bolinhas.find((x) => x.id === alvo.dataset.id && !x.marcada) : undefined;
    grade.current?.closest<HTMLElement>("#cartela")?.style.setProperty("--ensaio", String(b ? Math.min(1, (guardado + b.valor) / dados.meta) : 0));
  }

  function definir(b: Bolinha, marcada: boolean) {
    if (!marcada) avisarPote({ tipo: "tirou", id: b.id });
    iniciar(async () => {
      mudar({ ids: [b.id], marcada });
      let falha = "Não foi salvo. Verifique a internet e toque de novo.";
      const ok = await salvar([b.id], marcada).catch((e) => { falha = motivo(e, falha); return false; });
      if (!ok) {
        if (marcada) avisarPote({ tipo: "tirou", id: b.id });
        avisar({ texto: falha, falhou: true });
      }
      // A comemoração aparece no topo da página.
      else if (marcada && bolinhas.every((x) => x.marcada || x.id === b.id)) window.scrollTo({ top: 0 });
    });
  }

  function tocar(b: Bolinha, el: HTMLElement) {
    if (b.marcada) return setParaDesmarcar(b);
    definir(b, true);
    avisar({ texto: `${reais(b.valor)} guardados`, detalhe: marco(guardado, guardado + b.valor, dados.meta), desfazer: [b] });
    avisarPote({ tipo: "guardou", id: b.id, valor: b.valor, de: el.getBoundingClientRect() });
    navigator.vibrate?.(12);
    chocar(el);
    ondular(grade.current!, el);
    ensaiar(null);
  }

  function definirVarias(lista: Bolinha[], marcada: boolean) {
    const ids = lista.map((b) => b.id);
    if (!marcada) for (const id of ids) avisarPote({ tipo: "tirou", id });
    iniciar(async () => {
      mudar({ ids, marcada });
      let falha = marcada ? "Não foi salvo. Nenhuma bolinha foi marcada; tente de novo." : "Não foi desfeito. Verifique a internet e tente de novo.";
      const ok = await salvar(ids, marcada).catch((e) => { falha = motivo(e, falha); return false; });
      if (ok) {
        if (marcada && bolinhas.every((x) => x.marcada || ids.includes(x.id))) window.scrollTo({ top: 0 });
        return;
      }
      if (marcada) for (const id of ids) avisarPote({ tipo: "tirou", id });
      avisar({ texto: falha, falhou: true });
    });
  }

  /** Dinheiro extra: as bolinhas voam em fila. As últimas saem juntas, para a fila não demorar. */
  function guardarExtra(lista: Bolinha[]) {
    const soma = lista.reduce((a, b) => a + b.valor, 0);
    definirVarias(lista, true);
    avisar({ texto: `${reais(soma)} guardados`, detalhe: marco(guardado, guardado + soma, dados.meta), desfazer: lista });
    navigator.vibrate?.([12, 40, 12, 40, 20]);
    lista.forEach((b, i) => {
      const el = grade.current?.querySelector(`[data-id="${b.id}"]`);
      if (el) setTimeout(() => avisarPote({ tipo: "guardou", id: b.id, valor: b.valor, de: el.getBoundingClientRect() }), calmo() ? 0 : 350 + Math.min(i, 24) * 70);
    });
  }

  function desmarcar() {
    if (!paraDesmarcar) return;
    definir(paraDesmarcar, false);
    avisar({ texto: `${reais(paraDesmarcar.valor)} desmarcados` });
    setParaDesmarcar(null);
  }

  return (
    <section className="ct-cartao is-claro" id="cartela">
      <h2 className="ct-h2">{pessoal ? "Cartela pessoal" : minha ? "Sua cartela" : "Cartela"}{dados.numero > 1 && ` nº ${dados.numero}`}</h2>
      <p className="cf-andamento ct-num">
        <span><b className="ct-acento">{reais(guardado)}</b> de {reais(dados.meta)}</span>
        <span>{Math.floor((guardado / dados.meta) * 100)}%</span>
      </p>
      <span className="cf-barra" role="progressbar" aria-label="Quanto da cartela já foi guardado" aria-valuemin={0} aria-valuemax={dados.meta} aria-valuenow={guardado}>
        <i style={{ width: `${(guardado / dados.meta) * 100}%` }} />
      </span>

      {parte}
      {previsao && <p className="cf-previsao">{previsao}</p>}
      {plano && <Separar plano={plano} bolinhas={bolinhas} marcar={guardarExtra} lembrar={lembrar} />}
      {minha && <Extra bolinhas={bolinhas} marcar={guardarExtra} />}

      <div className="cf-filtros" role="group" aria-label="Destacar bolinhas por valor">
        {VALORES.map((v) => {
          const faltam = bolinhas.filter((b) => b.valor === v && !b.marcada).length;
          return (
            <button key={v} aria-pressed={filtro === v} aria-label={`Destacar as de ${v} reais: faltam ${faltam}`} onClick={() => {
              setFiltro(filtro === v ? null : v);
              if (filtro !== v) saltar(grade.current!, `[data-v="${v}"]`);
            }}>
              <b>{v}</b>
              <span>{faltam === 0 ? "completas" : `${faltam === 1 ? "falta" : "faltam"} ${faltam}`}</span>
            </button>
          );
        })}
      </div>

      <div className="cf-grade" ref={grade} onPointerOver={(e) => { if (e.pointerType === "mouse") ensaiar(e.target); }} onPointerLeave={() => ensaiar(null)} onFocus={(e) => ensaiar(e.target)} onBlur={() => ensaiar(null)}>
        {bolinhas.map((b) => {
          const classe = `cf-bola cf-ovo${b.marcada ? " cheia" : ""}${filtro && filtro !== b.valor ? " apagada" : ""}`;
          const nome = `${b.valor} reais`;
          return minha ? (
            <button key={b.id} data-id={b.id} data-v={b.valor} className={classe} aria-pressed={b.marcada} aria-label={nome} onClick={(e) => {
              tocar(b, e.currentTarget);
            }}>{b.valor}</button>
          ) : (
            <span key={b.id} data-v={b.valor} className={classe} role="img" aria-label={`${nome}, ${b.marcada ? "guardados" : "em aberto"}`}>{b.valor}</span>
          );
        })}
      </div>

      {aviso && (
        <UndoToast
          key={aviso.chave}
          title={aviso.texto}
          variant={aviso.falhou ? "error" : "success"}
          description={aviso.detalhe}
          // Erro ao salvar fica na tela até a pessoa fechar ou marcar de novo.
          duration={aviso.falhou ? 0 : 6000}
          showProgress={!aviso.falhou}
          restoredMessage="Desmarcado"
          onUndo={aviso.desfazer && (() => (aviso.desfazer!.length > 1 ? definirVarias(aviso.desfazer!, false) : definir(aviso.desfazer![0], false)))}
        />
      )}
      <SettleModal
        open={paraDesmarcar !== null}
        onClose={() => setParaDesmarcar(null)}
        size="sm"
        title={`Desmarcar ${reais(paraDesmarcar?.valor ?? 0)}?`}
        description={pessoal ? "O valor sai da sua meta pessoal." : "O valor sai do seu total e do ranking."}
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
