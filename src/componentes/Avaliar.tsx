"use client";

import { Star } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { avaliarJunto, deixarParaDepois } from "@/app/acoes";
import { ASSUNTOS, RELATO_MAXIMO, type Assunto } from "@/lib/validar";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { ocupado } from "./ocupado";
import { useEnvio } from "./useEnvio";

const EVENTO = "junto:avaliar", ESPERA = 8000, QUIETA = 4000;
export const abrirAvaliacao = () => dispatchEvent(new Event(EVENTO));
const NOTAS = ["", "Não gostei", "Podia ser melhor", "É bom", "Gostei", "Adorei!"];

/** `pedir`: já faz uma semana. Aparece sozinha, com a pessoa parada; também abre pela Sua conta. */
export function Avaliar({ pedir, temEmail }: { pedir: boolean; temEmail: boolean }) {
  const [aberta, setAberta] = useState<"sozinha" | "pedida" | null>(null);
  const [nota, setNota] = useState(0);
  const [escolhas, setEscolhas] = useState<Assunto[]>([]);
  const [texto, setTexto] = useState("");
  const jaVeio = useRef(false);
  const { fase, enviando, erro, setErro, enviar } = useEnvio();

  useEffect(() => {
    const abrir = () => setAberta("pedida");
    addEventListener(EVENTO, abrir);
    return () => removeEventListener(EVENTO, abrir);
  }, []);
  useEffect(() => {
    if (!pedir || jaVeio.current) return;
    let mexeu = Date.now();
    const anotar = () => { mexeu = Date.now(); };
    const jeitos = ["pointerdown", "keydown", "scroll"] as const;
    for (const j of jeitos) addEventListener(j, anotar, { passive: true, capture: true });
    let t = setTimeout(function tentar() {
      if (jaVeio.current) return;
      if (ocupado() || Date.now() - mexeu < QUIETA) t = setTimeout(tentar, 1000);
      else { jaVeio.current = true; setAberta("sozinha"); }
    }, ESPERA);
    return () => { clearTimeout(t); for (const j of jeitos) removeEventListener(j, anotar, { capture: true }); };
  }, [pedir]);

  function fechar() {
    if (enviando) return;
    if (aberta === "sozinha") deixarParaDepois().catch(() => {}); // se falhar, pergunta na próxima vez
    jaVeio.current = true;
    setAberta(null);
  }
  const limpar = () => { setNota(0); setEscolhas([]); setTexto(""); };
  return (
    <SettleModal open={aberta !== null} onClose={fechar} title="Avalie o Juntô" description={aberta === "sozinha" ? "Você já usa há mais de uma semana. O que está achando?" : "O que você está achando?"}>
      <form className="cf-form" onSubmit={async (e) => {
        e.preventDefault();
        if (!nota) return setErro("Toque nas estrelas para dar a sua nota.");
        if (await enviar(() => avaliarJunto({ nota, escolhas, texto, medida: `${innerWidth}x${innerHeight}${matchMedia("(display-mode: standalone)").matches ? " app" : ""}` }))) {
          jaVeio.current = true;
          setAberta(null);
          limpar();
        }
      }}>
        <fieldset className="cf-estrelas">
          <legend className="ct-oculto">Sua nota</legend>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className={n <= nota ? "is-cheia" : undefined}>
              <input type="radio" name="nota" className="ct-oculto" checked={nota === n} onChange={() => { setErro(null); setNota(n); }} />
              <Star aria-hidden /><span className="ct-oculto">{n} {n === 1 ? "estrela" : "estrelas"}, {NOTAS[n]}</span>
            </label>
          ))}
          <p aria-hidden>{NOTAS[nota] || "Toque para dar a nota"}</p>
        </fieldset>
        {nota > 0 && (
          <>
            <div className="ct-campo">
              <span id="avaliar-escolhas">{nota >= 4 ? "Do que você mais gosta?" : "O que precisa melhorar?"}<span className="cf-opcional"> (se quiser)</span></span>
              <div className="cf-escolha cf-assuntos" role="group" aria-labelledby="avaliar-escolhas">
                {(Object.keys(ASSUNTOS) as Assunto[]).map((a) => (
                  <button key={a} type="button" aria-pressed={escolhas.includes(a)} onClick={() => setEscolhas((l) => l.includes(a) ? l.filter((x) => x !== a) : [...l, a])}>{ASSUNTOS[a]}</button>
                ))}
              </div>
            </div>
            <div className="ct-campo">
              <label htmlFor="avaliar-texto">O que está bom e o que podia melhorar?<span className="cf-opcional"> (se quiser)</span></label>
              <textarea id="avaliar-texto" className="cf-folha" rows={3} maxLength={RELATO_MAXIMO} autoCapitalize="sentences" value={texto} onChange={(e) => { setErro(null); setTexto(e.target.value); }} />
            </div>
          </>
        )}
        <p className="cf-erro" role="alert">{erro}</p>
        <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Enviando…" feito="Obrigado!">Enviar avaliação</PressButton>
        {aberta === "sozinha" && <button type="button" className="cf-link justify-self-center" disabled={enviando} onClick={fechar}>Agora não</button>}
        {nota > 0 && <p className="cf-dica">Quem cuida do Juntô lê, com o seu nome{temEmail ? ", e pode responder no seu e-mail" : ""}. Seu par não vê.</p>}
      </form>
    </SettleModal>
  );
}
