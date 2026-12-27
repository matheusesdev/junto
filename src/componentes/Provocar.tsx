"use client";

import { useState } from "react";
import { mandarProvocacao } from "@/app/acoes";
import { PROVOCACOES, TEXTO_MAXIMO } from "@/lib/regras";
import { Carinha } from "./Carinha";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";

/** `avisa`: o par tem algum aparelho com os avisos ligados. */
export type DadosProvocar = { par: string; restam: number; avisa: boolean };

export function JanelaProvocar({ aberta, fechar, par, restam, avisa }: DadosProvocar & { aberta: boolean; fechar: () => void }) {
  const [texto, setTexto] = useState("");
  const [mandou, setMandou] = useState(false);
  const { enviando, erro, enviar } = useEnvio();
  const sair = () => { fechar(); setMandou(false); setTexto(""); };
  return (
    <SettleModal open={aberta} onClose={sair} title={mandou ? "Mandou bem" : `Provocar ${par}`}
      description={mandou ? undefined : restam > 0 ? `O aviso no celular não conta o que é. A surpresa só aparece no Juntô. ${restam === 1 ? "Resta 1" : `Restam ${restam}`} hoje.` : "Você já usou as provocações de hoje. Amanhã tem mais."}>
      {mandou ? (
        <div className="cf-mandou">
          <Carinha humor="piscando" />
          <p>{avisa ? `${par} vai receber um aviso misterioso agora.` : `${par} ainda não ligou os avisos no celular, então vai ver a surpresa quando abrir o Juntô.`}</p>
          <PressButton size="lg" fullWidth onClick={sair}>Fechar</PressButton>
        </div>
      ) : restam > 0 && (
        <form className="cf-form" onSubmit={async (e) => { e.preventDefault(); if (await enviar(() => mandarProvocacao(texto))) setMandou(true); }}>
          <div className="cf-frases" role="group" aria-label="Provocações prontas">
            {PROVOCACOES.map((f) => <button key={f} type="button" aria-pressed={texto === f} onClick={() => setTexto(f)}>{f}</button>)}
          </div>
          <div className="ct-campo">
            <label htmlFor="provocacao">Ou escreva a sua</label>
            <div className="cf-entrada">
              <input id="provocacao" value={texto} maxLength={TEXTO_MAXIMO} autoComplete="off" autoCapitalize="sentences" onChange={(e) => setTexto(e.target.value)} />
            </div>
          </div>
          <p className="cf-erro" role="alert">{erro}</p>
          <PressButton type="submit" size="lg" fullWidth disabled={enviando || !texto.trim()}>{enviando ? "Mandando…" : "Mandar"}</PressButton>
        </form>
      )}
    </SettleModal>
  );
}

export function Provocar(dados: DadosProvocar) {
  const [aberta, setAberta] = useState(false);
  return (
    <>
      <PressButton size="lg" onClick={() => setAberta(true)}>Provocar {dados.par}</PressButton>
      <JanelaProvocar {...dados} aberta={aberta} fechar={() => setAberta(false)} />
    </>
  );
}
