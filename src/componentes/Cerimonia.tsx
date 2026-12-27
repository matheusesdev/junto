"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { mandarProvocacao, trofeusVistos } from "@/app/acoes";
import { melhor, type Trofeu } from "@/lib/trofeus";
import { PressButton } from "./easyui/PressButton";
import { ocupado } from "./ocupado";
import type { DadosProvocar } from "./Provocar";
import { PalcoTrofeu } from "./trofeu/PalcoTrofeu";
import { Tacinha } from "./trofeu/Tacinha";
import { useEnvio } from "./useEnvio";

export type Novo = Pick<Trofeu, "chave" | "nome" | "como" | "fala" | "nivel" | "grupo" | "ganhou">;
/** Mais do que isto de uma vez vira uma cerimônia só. */
const LOTE = 3;

/** Todo troféu ganho e ainda não erguido passa por aqui, um de cada vez. */
export function Cerimonia({ novos, eu, tem, ao, provocar }: { novos: Novo[]; eu: string; tem: number; ao: number; provocar: DadosProvocar | null }) {
  const [atual, setAtual] = useState<Novo[] | null>(null);
  const [erguida, setErguida] = useState(false);
  const [contou, setContou] = useState(false);
  const { enviando, erro, enviar, setErro } = useEnvio();
  const feitos = useRef(new Set<string>());
  const router = useRouter();

  // Quem está marcando várias bolinhas seguidas não é interrompido.
  const ultimoToque = useRef(0);
  useEffect(() => {
    const tocou = (e: Event) => { ultimoToque.current = e.timeStamp; };
    addEventListener("pointerdown", tocou, true);
    return () => removeEventListener("pointerdown", tocou, true);
  }, []);

  useEffect(() => {
    // Quem perdeu o troféu, por desmarcar, pode ganhá-lo de novo nesta visita.
    for (const c of feitos.current) if (!novos.some((n) => n.chave === c)) feitos.current.delete(c);
    if (atual) return;
    const fila = novos.filter((n) => !feitos.current.has(n.chave));
    if (!fila.length) return;
    // Dá tempo de a bolinha cair no pote.
    let t = setTimeout(function tentar() {
      if (ocupado(true) || performance.now() - ultimoToque.current < 1300) { t = setTimeout(tentar, 300); return; }
      setErguida(false);
      setContou(false);
      setErro(null);
      setAtual(fila.length > LOTE ? fila : [fila[0]]);
    }, 600);
    return () => clearTimeout(t);
  }, [novos, atual, setErro]);

  function erguer() {
    setErguida(true);
    const chaves = atual!.map((t) => t.chave);
    for (const c of chaves) feitos.current.add(c);
    // Se falhar, volta na próxima vez que o Juntô abrir.
    trofeusVistos(chaves).catch(() => {});
  }
  // Fechar sem erguer não conta, mas não insiste nesta visita.
  function fechar() {
    for (const t of atual ?? []) feitos.current.add(t.chave);
    setAtual(null);
  }

  const lote = atual !== null && atual.length > 1;
  const t = atual && melhor(atual);
  const restam = novos.filter((n) => !feitos.current.has(n.chave)).length;
  return (
    <PalcoTrofeu
      peca={t} nome={eu} rotulo={lote ? "Troféus conquistados" : "Troféu conquistado"} erguida={erguida} aoErguer={erguer} fechar={fechar}
      antes={<p className="cf-palco-nota">{lote ? `Tem ${atual.length} troféus esperando por você.` : "Você ganhou um troféu."}</p>}
    >
      {t && lote ? (
        <>
          <h2>{atual.length} troféus de uma vez</h2>
          <div className="cf-lote">{atual.map((x) => <Tacinha key={x.chave} trofeu={x} />)}</div>
          <PressButton size="lg" fullWidth onClick={() => { fechar(); router.push("/trofeus"); }}>Ver minha estante</PressButton>
        </>
      ) : t && (
        <>
          <p className="cf-nivel">Troféu de {t.nivel}</p>
          <h2>{t.nome}</h2>
          <p>{t.como}. É o seu {tem - restam}º de {ao}.</p>
          <p className="cf-palco-fala">“{t.fala}”</p>
          <PressButton size="lg" fullWidth onClick={fechar}>{restam ? "Tem mais um!" : "Guardar na estante"}</PressButton>
          {provocar && provocar.restam > 0 && t.grupo !== "Os dois juntos" && (
            <button type="button" className={`cf-gabar${contou ? " is-feito" : ""}`} disabled={enviando || contou}
              onClick={async () => { if (await enviar(() => mandarProvocacao(`Ganhei o troféu ${t.nome}. E você, vai deixar?`), null)) setContou(true); }}>
              {contou ? "Provocação mandada" : `Se gabar para ${provocar.par}`}
            </button>
          )}
          {erro && <p role="alert">{erro}</p>}
        </>
      )}
    </PalcoTrofeu>
  );
}
