"use client";

import { Handshake } from "lucide-react";
import { useState } from "react";
import { combinarDupla, descombinarDupla } from "@/app/acoes";
import { reais } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";
import { useReais } from "./useReais";

/** `nome` é o do mês, em minúsculas. */
export type MesAberto = { mes: string; nome: string; combinado: { meta: number; quem: string } | null };

function Formulario({ meses, inicial, sugestao, pronto }: { meses: MesAberto[]; inicial: MesAberto; sugestao: number; pronto: () => void }) {
  const [mes, setMes] = useState(inicial.mes);
  const { valor, setValor, texto, campo, digitar } = useReais(inicial.combinado?.meta ?? sugestao);
  const { fase, erro, setErro, enviar } = useEnvio();
  return (
    <form className="cf-form" onSubmit={async (e) => {
      e.preventDefault();
      if (!valor) return setErro("Digite a meta dos dois.");
      if (await enviar(() => combinarDupla({ mes, meta: valor }))) pronto();
    }}>
      {meses.length > 1 && (
        <div className="cf-destino">
          <div className="cf-escolha" role="group" aria-label="Qual mês">
            {meses.map((m) => <button key={m.mes} type="button" aria-pressed={mes === m.mes} onClick={() => { setMes(m.mes); setErro(null); if (m.combinado) setValor(m.combinado.meta); }}>{m.nome[0].toUpperCase() + m.nome.slice(1)}</button>)}
          </div>
        </div>
      )}
      <div className="ct-campo">
        <label htmlFor="meta-dupla">Meta dos dois em {meses.find((m) => m.mes === mes)!.nome}</label>
        <div className="cf-entrada">
          <span aria-hidden>R$</span>
          <input ref={campo} id="meta-dupla" inputMode="numeric" autoComplete="off" value={texto} onChange={(e) => { setErro(null); digitar(e); }} />
        </div>
        <p className="cf-dica">Pelo ritmo de vocês, {reais(sugestao)} dá trabalho sem ser impossível.</p>
      </div>
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Combinando…" feito="Combinado!">Jogar em dupla</PressButton>
    </form>
  );
}

/** Convite para um mês sem disputa, ou o que já está combinado e ainda pode mudar. */
export function CombinarDupla({ meses, sugestao, par }: { meses: MesAberto[]; sugestao: number; par: string }) {
  // A lista fica como estava ao abrir: o mês combinado sai de `livres` antes de a janela fechar.
  const [abrindo, setAbrindo] = useState<{ inicial: MesAberto; meses: MesAberto[] } | null>(null);
  const { enviando, erro, enviar } = useEnvio();
  const livres = meses.filter((m) => !m.combinado);
  return (
    <section className="ct-cartao is-claro cf-pilha" id="dupla">
      <h2 className="ct-h2">Mês em dupla</h2>
      {meses.filter((m) => m.combinado).map((m) => (
        <div key={m.mes} className="cf-combinado">
          <Handshake aria-hidden />
          <p>Em {m.nome} vocês jogam no mesmo time. A meta é <b>{reais(m.combinado!.meta)}</b>, combinada por {m.combinado!.quem}.</p>
          <span>
            <button type="button" className="cf-link" onClick={() => setAbrindo({ inicial: m, meses: [m] })}>Mudar a meta</button>
            <button type="button" className="cf-link" disabled={enviando} onClick={() => enviar(() => descombinarDupla(m.mes), "Voltou a ser mês de disputa")}>Voltar à disputa</button>
          </span>
        </div>
      ))}
      {livres.length > 0 && (
        <>
          <p>{livres.length < meses.length ? `${livres[0].nome[0].toUpperCase() + livres[0].nome.slice(1)} ainda é de disputa.` : `Um mês sem disputa: você e ${par} contra uma meta só. Não tem campeão nem aposta, mas tem um troféu que só sai assim.`}</p>
          <PressButton size="lg" variant="outline" onClick={() => setAbrindo({ inicial: livres[0], meses: livres })}>{livres.length === 1 ? `Jogar ${livres[0].nome} em dupla` : "Combinar um mês em dupla"}</PressButton>
        </>
      )}
      {erro && <p className="cf-erro" role="alert">{erro}</p>}
      <SettleModal open={abrindo !== null} onClose={() => setAbrindo(null)} title="Mês em dupla" description={`${par} recebe um aviso. Dá para mudar até o dia 5 do mês combinado; depois, está valendo.`}>
        {abrindo && <Formulario {...abrindo} sugestao={sugestao} pronto={() => setAbrindo(null)} />}
      </SettleModal>
    </section>
  );
}
