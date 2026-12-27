"use client";

import { useState, type CSSProperties } from "react";
import { mudarDivisao, responderProposta } from "@/app/acoes";
import { emReais, minhaParte } from "@/lib/partes";
import { reais } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";

const PRONTAS = [30, 40, 50, 60, 70];

/** Escolha da divisão: a minha porcentagem à esquerda, a do par à direita, com os reais de cada um mudando junto. */
export function EscolherDivisao({ valor, minha, mudar, lado, par }: { valor: number; minha: number; mudar: (p: number) => void; lado: number; par: string }) {
  const [um, dois] = emReais(valor, minhaParte(minha, lado));
  const [meu, dele] = lado === 1 ? [um, dois] : [dois, um];
  return (
    <div className="cf-dividir">
      <div className="cf-dividir-dois" aria-live="polite">
        <p className={`p${lado}`}><span>Você</span><b>{minha}%</b><em>{reais(meu)}</em></p>
        <p className={`p${3 - lado}`}><span>{par}</span><b>{100 - minha}%</b><em>{reais(dele)}</em></p>
      </div>
      <input type="range" min={10} max={90} step={5} value={minha} onChange={(e) => mudar(Number(e.target.value))} aria-label="Sua parte da meta" aria-valuetext={`${minha}% para você, ${100 - minha}% para ${par}`}
        className={`p${lado}`} style={{ "--p": `${((minha - 10) / 80) * 100}%` } as CSSProperties} />
      <div className="cf-sugestoes" role="group" aria-label="Divisões prontas">
        {PRONTAS.map((p) => <button key={p} type="button" aria-pressed={minha === p} aria-label={`${p}% para você e ${100 - p}% para ${par}`} onClick={() => mudar(p)}>{p}/{100 - p}</button>)}
      </div>
    </div>
  );
}

export type DadosDaDivisao = {
  meta: string; valor: number; parte1: number; lado: number; par: string | null;
  /** Quanto cada lado já guardou para esta meta, e o que o dinheiro rendeu. */
  guardou: [number, number]; rendeu: number;
  proposta: { parte1: number; minha: boolean } | null;
};

/** O pedido de mudança, para quem recebeu decidir e para quem mandou acompanhar. */
export function Proposta({ dados: d }: { dados: DadosDaDivisao }) {
  const { fase, enviando, erro, enviar } = useEnvio();
  const [tocado, setTocado] = useState<boolean | null>(null);
  if (!d.proposta || !d.par) return null;
  const { parte1, minha } = d.proposta;
  const nova = minhaParte(parte1, d.lado), atual = minhaParte(d.parte1, d.lado);
  const valores = emReais(d.valor, parte1);
  const responder = (aceita: boolean) => {
    setTocado(aceita);
    enviar(() => responderProposta(aceita, parte1), aceita ? "Divisão aceita. Já está valendo" : minha ? "Proposta retirada" : "Ficou como estava");
  };
  return (
    <div className="cf-proposta">
      <h3 className="ct-h2">{minha ? `Esperando ${d.par} responder` : `${d.par} propôs outra divisão`}</h3>
      <p>{minha ? "Você propôs " : "Ficaria "}<b>{nova}% para você ({reais(valores[d.lado - 1])})</b> e <b>{100 - nova}% para {d.par} ({reais(valores[2 - d.lado])})</b>. Por enquanto vale {atual}% e {100 - atual}%.</p>
      <div className="cf-baixar-dois">
        {minha
          ? <PressButton size="lg" variant="outline" fase={fase} indo="Retirando…" onClick={() => responder(false)}>Desistir da proposta</PressButton>
          : <>
              <PressButton size="lg" fase={tocado ? fase : undefined} disabled={enviando} onClick={() => responder(true)}>Aceitar a divisão</PressButton>
              <PressButton size="lg" variant="outline" fase={tocado === false ? fase : undefined} disabled={enviando} onClick={() => responder(false)}>Manter como está</PressButton>
            </>}
      </div>
      <p className="cf-erro" role="alert">{erro}</p>
    </div>
  );
}

/** Em Nós dois: quanto da meta cabe a cada um e quanto cada um já fez. */
export function Divisao({ dados: d }: { dados: DadosDaDivisao }) {
  const [aberta, setAberta] = useState(false);
  const atual = minhaParte(d.parte1, d.lado);
  const [minha, setMinha] = useState(atual);
  const { fase, erro, setErro, enviar } = useEnvio();
  const valores = emReais(d.valor, d.parte1);
  const par = d.par ?? "Seu par";
  return (
    <section className="ct-cartao is-claro cf-pilha" id="divisao">
      <h2 className="ct-h2">A parte de cada um</h2>
      <Proposta dados={d} />
      <ul className="cf-partes">
        {[d.lado, 3 - d.lado].map((lado) => {
          const cabe = valores[lado - 1], tem = d.guardou[lado - 1];
          return (
            <li key={lado} className={`p${lado}`}>
              <p><b className="cf-quem">{lado === d.lado ? "Você" : par}</b> <span className="ct-num">{minhaParte(d.parte1, lado)}%</span></p>
              <span className="cf-barra" aria-hidden><i style={{ width: `${Math.min(1, tem / cabe) * 100}%` }} /></span>
              <p className="cf-dica">{reais(tem)} de {reais(cabe)}{tem >= cabe && ". Parte completa!"}</p>
            </li>
          );
        })}
      </ul>
      {d.rendeu > 0 && <p className="cf-dica">Os {reais(d.rendeu)} que o dinheiro rendeu ajudam os dois e não entram na parte de ninguém.</p>}
      {!d.par && <p className="cf-dica">Você ainda está só. Quando o seu par entrar, vocês combinam a divisão: ela só muda se os dois aceitarem.</p>}
      <button type="button" className="cf-link" onClick={() => { setMinha(atual); setErro(null); setAberta(true); }}>Mudar a divisão</button>
      <SettleModal open={aberta} onClose={() => setAberta(false)} title="Como vocês dividem?"
        description={d.par ? `A mudança só vale depois que ${d.par} aceitar.` : "Pode ser meio a meio ou de outro jeito."}>
        <form className="cf-form" onSubmit={async (e) => { e.preventDefault(); if (await enviar(() => mudarDivisao(minha))) setAberta(false); }}>
          <EscolherDivisao valor={d.valor} minha={minha} mudar={setMinha} lado={d.lado} par={par} />
          <p className="cf-erro" role="alert">{erro}</p>
          <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Enviando…" feito={d.par ? "Proposta enviada!" : "Divisão salva!"} disabled={minha === atual && !d.proposta}>{d.par ? `Propor a ${d.par}` : "Salvar a divisão"}</PressButton>
        </form>
      </SettleModal>
    </section>
  );
}
