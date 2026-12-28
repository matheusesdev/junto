"use client";

import { useState } from "react";
import { salvarLembrete } from "@/app/acoes";
import { HORAS, SEMANA, type Lembrete as Dados } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { useEnvio } from "./useEnvio";

const emPalavras = ({ tipo, dia, hora }: Dados) =>
  `${tipo === "dia" ? "Todo dia" : tipo === "semana" ? `${dia === 0 || dia === 6 ? "Todo" : "Toda"} ${SEMANA[dia!]}` : `Todo dia ${dia} do mês`}, às ${hora}h`;

/** O dia e a hora em que a pessoa quer ser lembrada de guardar. */
export function Lembrete({ atual }: { atual: Dados | null }) {
  const [tipo, setTipo] = useState(atual?.tipo ?? "mes");
  const [dia, setDia] = useState(atual?.dia ?? 5);
  const [hora, setHora] = useState(atual?.hora ?? 19);
  const { fase, enviando, erro, enviar } = useEnvio();
  const desligar = useEnvio();
  const igual = atual !== null && atual.tipo === tipo && atual.hora === hora && (tipo === "dia" || atual.dia === dia);
  const mudarTipo = (t: Dados["tipo"]) => { setTipo(t); setDia(5); };
  return (
    <section className="ct-cartao is-claro cf-avisos">
      <h2 className="ct-h2">Lembrete para guardar</h2>
      <p>{atual ? <><b>{emPalavras(atual)}.</b> Só chega se você ainda não tiver guardado no dia. Para quem guarda por mês, também não chega se o mês já estiver feito.</> : "Escolha quando quer ser lembrado, como no dia do pagamento. Só chega se você ainda não tiver guardado no dia."}</p>
      <form className="cf-form cf-lembrete" onSubmit={(e) => { e.preventDefault(); enviar(() => salvarLembrete({ tipo, dia, hora })); }}>
        <div className="cf-escolha" role="group" aria-label="De quanto em quanto tempo">
          {([["dia", "Todo dia"], ["semana", "Toda semana"], ["mes", "Todo mês"]] as const).map(([t, nome]) => (
            <button key={t} type="button" aria-pressed={tipo === t} onClick={() => mudarTipo(t)}>{nome}</button>
          ))}
        </div>
        <div className="cf-quando">
          {tipo !== "dia" && (
            <div className="ct-campo">
              <label htmlFor="lembrete-dia">Dia</label>
              <div className="cf-entrada">
                <select id="lembrete-dia" value={dia} onChange={(e) => setDia(Number(e.target.value))}>
                  {tipo === "semana" ? SEMANA.map((n, i) => <option key={n} value={i}>{n}</option>) : Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </div>
            </div>
          )}
          <div className="ct-campo">
            <label htmlFor="lembrete-hora">Horário</label>
            <div className="cf-entrada">
              <select id="lembrete-hora" value={hora} onChange={(e) => setHora(Number(e.target.value))}>
                {HORAS.map((h) => <option key={h} value={h}>{h}h</option>)}
              </select>
            </div>
          </div>
        </div>
        <p className="cf-dica">Pode chegar até 15 minutos depois. Precisa dos avisos no celular ligados.</p>
        <p className="cf-erro" role="alert">{erro ?? desligar.erro}</p>
        <PressButton type="submit" size="lg" fase={fase} indo="Salvando…" feito="Lembrete salvo!" disabled={igual}>{igual ? "Lembrete ligado" : atual ? "Mudar lembrete" : "Ligar lembrete"}</PressButton>
      </form>
      {atual && <button type="button" className="cf-link" disabled={enviando || desligar.enviando} onClick={() => desligar.enviar(() => salvarLembrete(null), "Lembrete desligado")}>{desligar.enviando ? "Desligando…" : "Desligar lembrete"}</button>}
    </section>
  );
}
