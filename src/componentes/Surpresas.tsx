"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { surpresaVista } from "@/app/acoes";
import type { Parte } from "@/lib/marcos";
import { Carinha } from "./Carinha";
import { AccessibleDialog } from "./easyui/AccessibleDialog";
import { PressButton } from "./easyui/PressButton";
import { ocupado } from "./ocupado";
import { avisarPote } from "./pote/avisos";
import { JanelaProvocar, type DadosProvocar } from "./Provocar";

export type Surpresa =
  | { tipo: "provocacao"; qual: string; texto: string }
  | { tipo: "desafio"; qual: string; texto: string; passou: boolean }
  | { tipo: "marco"; qual: string; texto: string; parte: Parte; temFoto: boolean }
  | { tipo: "bilhete"; qual: string; texto: string; parte: Parte; quando: string }
  | { tipo: "mes"; dupla?: boolean; qual: string; mes: string; titulo: string; placar: string; premio: string | null };

const CHEGOU: Record<Parte, string> = { 25: "Um quarto do caminho!", 50: "Metade do caminho!", 75: "Falta só um quarto!", 100: "Vocês chegaram!" };

/** Bolinhas que saltam do mascote: valor, para que lado, até que altura e quanto giram. */
const CHUVA = [5, 100, 20, 50, 10, 100, 5, 20, 50, 10, 20, 100].map((valor, i) => [valor, (i - 5.5) * 27, -150 - ((i * 53) % 90), (i % 2 ? 1 : -1) * (120 + i * 20)] as const);

/** O que ficou esperando a pessoa abrir o Juntô. Primeiro o mistério; o toque revela. */
export function Surpresas({ lista, provocar }: { lista: Surpresa[]; provocar: DadosProvocar | null }) {
  const [atual, setAtual] = useState<Surpresa | null>(null);
  const [aberta, setAberta] = useState(false);
  const [resposta, setResposta] = useState(false);
  const vistas = useRef(new Set<string>());
  const calmo = useReducedMotion();
  const router = useRouter();

  useEffect(() => {
    if (atual || resposta) return;
    const proxima = lista.find((s) => !vistas.current.has(s.tipo + s.qual));
    if (!proxima) return;
    // Espera a pessoa terminar o que está fazendo.
    let t = setTimeout(function tentar() {
      if (ocupado()) t = setTimeout(tentar, 1000);
      else { setAberta(false); setAtual(proxima); }
    }, 700);
    return () => clearTimeout(t);
  }, [lista, atual, resposta]);

  function revelar() {
    if (!atual || aberta) return;
    setAberta(true);
    navigator.vibrate?.([20, 60, 30]);
    if (atual.tipo !== "provocacao") avisarPote({ tipo: "festa" });
    vistas.current.add(atual.tipo + atual.qual);
    // Se falhar, ela volta da próxima vez que o Juntô abrir.
    surpresaVista(atual.tipo, atual.qual).catch(() => {});
  }
  // Fechar sem revelar não conta como vista, mas não insiste nesta visita.
  function fechar() {
    if (atual) vistas.current.add(atual.tipo + atual.qual);
    setAtual(null);
  }

  const par = provocar?.par ?? "Seu par";
  return (
    <>
      <AccessibleDialog open={atual !== null} onOpenChange={(a) => !a && fechar()} label={atual?.tipo === "mes" ? "Resultado do mês" : atual?.tipo === "desafio" ? "Desafio da semana" : atual?.tipo === "marco" ? "Caminho da meta" : atual?.tipo === "bilhete" ? `Bilhete de ${par}` : `Surpresa de ${par}`} className="cf-surpresa">
        {atual && (
          <>
            <div className="cf-surpresa-fala" aria-live="polite">
              <motion.div
                key={String(aberta)}
                className={aberta ? "is-aberta" : undefined}
                initial={calmo ? { opacity: 0 } : { opacity: 0, scale: 0.5, y: 24 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={calmo ? { duration: 0.2 } : { type: "spring", duration: 0.55, bounce: 0.45, delay: aberta ? 0.12 : 0.5 }}
              >
                {!aberta ? (atual.tipo === "mes" ? <>Acabou {atual.mes}. {atual.dupla ? "Será que vocês bateram a meta?" : "Quem será que ganhou?"}</> : atual.tipo === "desafio" ? <>Ei! {atual.passou ? "Semana passada vocês aprontaram" : "Olha o que vocês dois aprontaram"}…</> : atual.tipo === "marco" ? <>Parem tudo. Olhem onde vocês estão…</> : atual.tipo === "bilhete" ? <>{par} deixou um bilhete esperando você chegar aqui…</> : <>Psiu… {par} deixou uma coisa pra você.</>)
                  : atual.tipo === "mes" ? <>{atual.titulo}</> : atual.tipo === "desafio" ? <>Desafio cumprido!</> : atual.tipo === "marco" ? <>{CHEGOU[atual.parte]}</> : atual.tipo === "bilhete" ? <>Para você</> : <>“{atual.texto}”</>}
              </motion.div>
            </div>
            <motion.button
              type="button" className="cf-surpresa-cara" onClick={revelar} aria-hidden tabIndex={-1} disabled={aberta}
              initial={calmo ? { opacity: 0 } : { x: "110vw", y: -160, rotate: 18 }}
              animate={{ opacity: 1, x: 0, y: 0, rotate: 0 }}
              transition={calmo ? { duration: 0.2 } : { type: "spring", duration: 1.1, bounce: 0.2 }}
            >
              <motion.span
                key={String(aberta)}
                animate={calmo ? {} : aberta ? { y: [0, -70, 0, -26, 0], scaleY: [0.8, 1.06, 0.9, 1.02, 1] } : { rotate: [0, -6, 6, -4, 4, 0] }}
                transition={aberta ? { duration: 1 } : { duration: 0.7, delay: 1.3, repeat: Infinity, repeatDelay: 1.5 }}
              >
                <Carinha humor={!aberta ? "pedindo" : atual.tipo === "provocacao" ? "piscando" : "feliz"} />
              </motion.span>
              {aberta && (atual.tipo === "desafio" || atual.tipo === "marco") && !calmo && CHUVA.map(([valor, x, y, giro], i) => (
                <motion.i key={i} data-v={valor} className="cf-bola cf-ovo cheia cf-voa" aria-hidden
                  initial={{ x: 0, y: 0, scale: 0.3, opacity: 1 }}
                  animate={{ x, y: [0, y, y + 260], scale: 1, rotate: giro, opacity: [1, 1, 0] }}
                  transition={{ duration: 1.5, delay: 0.1 + i * 0.03, times: [0, 0.4, 1], ease: ["easeOut", "easeIn"], x: { duration: 1.5, delay: 0.1 + i * 0.03, ease: "easeOut" } }}
                >{valor}</motion.i>
              ))}
            </motion.button>
            {!aberta ? (
              <PressButton size="lg" fullWidth onClick={revelar}>{atual.tipo === "bilhete" ? "Abrir o bilhete" : atual.tipo === "mes" ? (atual.dupla ? "Ver se deu" : "Ver quem ganhou") : atual.tipo === "desafio" ? "O que foi?" : atual.tipo === "marco" ? "Onde a gente está?" : "Ver o que é"}</PressButton>
            ) : atual.tipo === "desafio" ? (
              <>
                <p className="cf-surpresa-nota">{atual.texto}: feito, com {par} no mesmo time.</p>
                <PressButton size="lg" fullWidth onClick={fechar}>Que venha o próximo</PressButton>
              </>
            ) : atual.tipo === "bilhete" ? (
              <>
                <blockquote className="cf-carta"><p>{atual.texto}</p><footer>{par}, em {atual.quando}, para abrir em {atual.parte}% do caminho</footer></blockquote>
                <PressButton size="lg" fullWidth onClick={fechar}>Guardar no caminho</PressButton>
              </>
            ) : atual.tipo === "marco" ? (
              <>
                <p className="cf-surpresa-nota">{atual.temFoto ? `${atual.texto}: já tem foto deste ponto do caminho.` : `Esse ponto do caminho até ${atual.texto} merece uma foto.`}</p>
                <PressButton size="lg" fullWidth onClick={() => { fechar(); router.push("/nos-dois#caminho"); }}>{atual.temFoto ? "Ver a foto" : "Colocar a foto"}</PressButton>
                <PressButton size="lg" fullWidth variant="secondary" onClick={fechar}>Depois</PressButton>
              </>
            ) : atual.tipo === "mes" ? (
              <>
                <p className="cf-surpresa-nota">{atual.placar}{atual.premio && <> <b>{atual.premio}</b></>}</p>
                <PressButton size="lg" fullWidth onClick={() => { fechar(); router.push("/ranking"); }}>Começar o mês novo</PressButton>
              </>
            ) : (
              <>
                <p className="cf-surpresa-nota">{par} mandou.</p>
                <PressButton size="lg" fullWidth onClick={() => { fechar(); router.push("/"); }}>Guardar agora</PressButton>
                {provocar && provocar.restam > 0 && <PressButton size="lg" fullWidth variant="secondary" onClick={() => { fechar(); setResposta(true); }}>Provocar de volta</PressButton>}
              </>
            )}
          </>
        )}
      </AccessibleDialog>
      {provocar && <JanelaProvocar {...provocar} aberta={resposta} fechar={() => setResposta(false)} />}
    </>
  );
}
