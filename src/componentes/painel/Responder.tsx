"use client";

import { Check, RotateCcw, Send } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { moverMensagem, responderMensagem } from "@/app/painel/acoes";
import type { Situacao } from "@/lib/mensagens";
import { avisar } from "./Aviso";
import { motivo } from "../useEnvio";

/** `para`: quem recebe, ou null quando não há e-mail. */
export function Responder({ id, para, nome, situacao, conferido }: { id: string; para: string | null; nome: string; situacao: Situacao; conferido: boolean }) {
  const router = useRouter(), busca = useSearchParams();
  const [texto, setTexto] = useState("");
  const [indo, setIndo] = useState<"resposta" | "mover" | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  /** Sem isto, uma mensagem que chegasse agora tomaria o lugar desta, e a resposta iria para outra pessoa. */
  const segurar = () => {
    if (busca.get("m") === id) return;
    const novo = new URLSearchParams(busca);
    novo.set("m", id);
    router.replace(`/painel?${novo}`, { scroll: false });
  };
  const fazer = async (qual: "resposta" | "mover", acao: () => Promise<string | null>, bom: string) => {
    setIndo(qual);
    setErro(null);
    const erro = await acao().catch((e) => motivo(e, "Não foi. Verifique a internet e tente de novo."));
    setIndo(null);
    setErro(erro);
    if (!erro) avisar(bom); // fora daqui, porque a mensagem pode sair da lista
    return !erro;
  };
  const resolvida = situacao === "resolvida";
  return (
    <form className="pn-responder" onSubmit={async (e) => {
      e.preventDefault();
      if (!texto.trim()) return setErro("Escreva a resposta.");
      if (await fazer("resposta", () => responderMensagem(id, texto), "Resposta enviada por e-mail.")) setTexto("");
    }}>
      {para ? (
        <div className="pn-caixa">
          <textarea aria-label={`Responder ${nome}`} placeholder="Escreva a resposta" rows={2} maxLength={4000} value={texto} onFocus={segurar} disabled={indo === "resposta"} onChange={(e) => { setTexto(e.target.value); setErro(null); }} />
          <span>Para {para}{!conferido && " (não conferido)"}</span>
        </div>
      ) : <p className="pn-sem">Sem e-mail para responder.</p>}
      <div className="pn-botoes">
        <button type="button" className="pn-claro" disabled={indo !== null} onClick={() => fazer("mover", () => moverMensagem(id, resolvida ? "nova" : "resolvida"), resolvida ? "Voltou para Novas." : "Marcada como resolvida.")}>
          {resolvida ? <RotateCcw aria-hidden /> : <Check aria-hidden />}{resolvida ? "Reabrir" : "Marcar resolvida"}
        </button>
        {para && <button type="submit" className="pn-forte" disabled={indo !== null}><Send aria-hidden />{indo === "resposta" ? "Enviando…" : "Enviar resposta"}</button>}
      </div>
      <p role="alert" className={erro ? "pn-erro" : "ct-oculto"}>{erro}</p>
    </form>
  );
}
