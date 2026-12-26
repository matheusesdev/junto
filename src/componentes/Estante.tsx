"use client";

import { useState } from "react";
import type { Trofeu } from "@/lib/trofeus";
import { PressButton } from "./easyui/PressButton";
import { PalcoTrofeu } from "./trofeu/PalcoTrofeu";
import { SettleModal } from "./easyui/SettleModal";
import { Tacinha } from "./trofeu/Tacinha";

/** `par`: a outra pessoa já tem este. */
export type NaEstante = Trofeu & { par: boolean };

const porExtenso = (dia: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${dia}T00:00:00Z`));

/** Uma prateleira. Tocar num troféu ganho traz a taça de volta; num que falta, mostra o caminho. */
export function Prateleira({ trofeus, eu, par, cores }: { trofeus: NaEstante[]; eu: string; par: string | null; cores: [string, string] }) {
  const [aberto, setAberto] = useState<NaEstante | null>(null);
  const fechar = () => setAberto(null);
  const falta = aberto && !aberto.ganhou ? aberto : null;
  return (
    <>
      <ul className="cf-prateleira">
        {trofeus.map((t) => (
          <li key={t.chave}>
            <button type="button" onClick={() => setAberto(t)} aria-label={`${t.nome}, troféu de ${t.nivel}. ${t.ganhou ? "Você tem" : "Você ainda não tem"}${t.par ? `, ${par} tem` : ""}.`}>
              <Tacinha trofeu={t} />
              <b>{t.nome}</b>
              <span className="cf-quem-tem">
                {t.ganhou && <i className={cores[0]}>{eu[0]}</i>}
                {t.par && par && <i className={cores[1]}>{par[0]}</i>}
                {!t.ganhou && !t.par && t.parte > 0 && <span className="cf-barra"><i style={{ width: `${t.parte * 100}%` }} /></span>}
              </span>
            </button>
          </li>
        ))}
        {/* Completa a tábua da última fila */}
        {Array.from({ length: (3 - (trofeus.length % 3)) % 3 }, (_, i) => <li key={i} className="is-vazia" aria-hidden />)}
      </ul>
      <PalcoTrofeu peca={aberto?.ganhou ? aberto : null} nome={eu} rotulo={aberto?.nome ?? "Troféu"} erguida fechar={fechar}>
        {aberto && (
          <>
            <p className="cf-nivel">Troféu de {aberto.nivel}</p>
            <h2>{aberto.nome}</h2>
            <p>{aberto.como}.{aberto.quando && ` Ganho em ${porExtenso(aberto.quando)}.`}</p>
            <p className="cf-palco-fala">“{aberto.fala}”</p>
            {par && <p>{aberto.par ? `${par} também tem este.` : `${par} ainda não tem este.`}</p>}
            <PressButton size="lg" fullWidth onClick={fechar}>Voltar para a estante</PressButton>
          </>
        )}
      </PalcoTrofeu>
      <SettleModal open={falta !== null} onClose={fechar} size="sm" title={falta?.nome ?? ""} description={falta ? `${falta.como.replace(/\.$/, "")}.` : undefined}>
        {falta && (
          <div className="cf-falta">
            <Tacinha trofeu={falta} />
            {falta.andamento && !falta.chave.startsWith("segredo") && (
              <>
                <span className="cf-barra"><i style={{ width: `${falta.parte * 100}%` }} /></span>
                <p>Você tem {falta.andamento}.</p>
              </>
            )}
            {falta.par && <p>{par} já tem este. Vai deixar?</p>}
            <PressButton size="lg" fullWidth onClick={fechar}>Fechar</PressButton>
          </div>
        )}
      </SettleModal>
    </>
  );
}
