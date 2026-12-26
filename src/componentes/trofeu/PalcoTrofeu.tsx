"use client";

import { useReducedMotion } from "framer-motion";
import { Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Nivel } from "@/lib/trofeus";
import { AccessibleDialog } from "../easyui/AccessibleDialog";
import type { Taca3D } from "./cena";
import { iconeDo } from "./icones";
import { fanfarra, ligarSom, pararSubida, somLigado, subir } from "./som";
import { Tacinha } from "./Tacinha";

type Peca = { chave: string; nivel: Nivel };
type Props = {
  peca: Peca | null; // null fecha
  nome: string; // gravado na placa
  rotulo: string;
  erguida: boolean;
  aoErguer?: () => void;
  fechar: () => void;
  antes?: ReactNode;
  children: ReactNode;
};

/** Tela cheia com a taça em 3D: segurar ergue; depois de erguida, arrastar gira. */
export function PalcoTrofeu({ peca, rotulo, fechar, ...resto }: Props) {
  return (
    <AccessibleDialog
      open={peca !== null} onOpenChange={(a) => !a && fechar()} label={rotulo} closeOnOutsidePress={false}
      positionClassName="fixed inset-0 z-50" backdropClassName="bg-black/80" className="cf-cerimonia"
    >
      {peca && <Miolo key={peca.chave} peca={peca} fechar={fechar} {...resto} />}
    </AccessibleDialog>
  );
}

function Miolo({ peca, nome, erguida, aoErguer, fechar, antes, children }: Omit<Props, "peca" | "rotulo"> & { peca: Peca }) {
  const palco = useRef<HTMLDivElement>(null);
  const pe = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const desenho = useRef<HTMLSpanElement>(null);
  const taca = useRef<Taca3D | null>(null);
  const [plana, setPlana] = useState(false); // sem WebGL
  const [comSom, setComSom] = useState(somLigado);
  const calmo = useReducedMotion() ?? false;
  const inicio = useRef({ nome, erguida, calmo, nivel: peca.nivel });
  const Icone = iconeDo(peca.chave);

  useEffect(() => {
    let viva = true;
    (async () => {
      const { criarTaca } = await import("./cena");
      if (!viva) return;
      const t = await criarTaca(tela.current!, { pe: pe.current!.offsetHeight, ...inicio.current, icone: desenho.current!.innerHTML });
      if (viva) taca.current = t;
      else t.destruir();
    })().catch(() => viva && setPlana(true));
    return () => { viva = false; taca.current?.destruir(); taca.current = null; };
  }, []);

  // O texto muda de altura quando a taça sobe; ela e os raios acompanham.
  useEffect(() => {
    const o = new ResizeObserver(() => {
      palco.current?.style.setProperty("--pe", `${pe.current!.offsetHeight}px`);
      taca.current?.abrirEspaco(pe.current!.offsetHeight);
    });
    o.observe(pe.current!);
    return () => o.disconnect();
  }, [erguida]);

  // A força sobe enquanto o dedo segura e cede quando solta. Toques curtos repetidos também chegam lá.
  const forca = useRef(0);
  const segurando = useRef(false);
  const ultimo = useRef(0); // depois de cada toque a força espera um pouco antes de ceder
  const feito = useRef(erguida);
  const chamar = useRef(aoErguer);
  useEffect(() => { chamar.current = aoErguer; }, [aoErguer]);
  function erguer() {
    if (feito.current) return;
    feito.current = true;
    segurando.current = false;
    taca.current?.erguer();
    palco.current?.style.setProperty("--forca", "0");
    fanfarra();
    navigator.vibrate?.([30, 40, 30, 40, 120]);
    chamar.current?.();
  }
  const erguerJa = useRef(erguer);
  useEffect(() => { erguerJa.current = erguer; });
  useEffect(() => {
    if (feito.current) return;
    let quadro = 0, antes = performance.now(), degrau = 0;
    const passo = (agora: number) => {
      const dt = Math.min(0.25, (agora - antes) / 1000);
      antes = agora;
      const f = (forca.current = Math.max(0, Math.min(1, forca.current + (segurando.current ? dt / 1.25 : agora - ultimo.current < 900 ? 0 : -dt * 0.35))));
      taca.current?.forcar(f);
      palco.current?.style.setProperty("--forca", f.toFixed(3));
      if (segurando.current) {
        subir(f);
        if (Math.floor(f * 6) > degrau) navigator.vibrate?.(8 + f * 14);
      } else if (f === 0) pararSubida();
      else subir(f * 0.6);
      degrau = Math.floor(f * 6);
      if (f >= 1) return erguerJa.current();
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => { cancelAnimationFrame(quadro); pararSubida(); };
  }, []);

  const dedo = useRef<{ x: number; em: number } | null>(null);
  return (
    <div
      ref={palco} className={`cf-palco is-${peca.nivel}${erguida ? " is-erguida" : ""}`}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest("[data-fora]")) return;
        if (!feito.current) {
          if (calmo) return erguer();
          segurando.current = true;
          ultimo.current = performance.now();
          forca.current = Math.min(1, forca.current + 0.2);
          if (forca.current >= 1) return erguer();
        } else {
          dedo.current = { x: e.clientX, em: e.timeStamp };
          taca.current?.segurar();
        }
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!dedo.current) return;
        taca.current?.puxar(e.clientX - dedo.current.x, (e.timeStamp - dedo.current.em) / 1000);
        dedo.current = { x: e.clientX, em: e.timeStamp };
      }}
      onPointerUp={() => { segurando.current = false; dedo.current = null; taca.current?.soltar(); }}
      onPointerCancel={() => { segurando.current = false; dedo.current = null; taca.current?.soltar(); }}
    >
      <span ref={desenho} hidden><Icone size={132} strokeWidth={2} /></span>
      <span className="cf-raios" aria-hidden />
      <span className="cf-clarao" aria-hidden />
      {plana ? <span className="cf-plana"><Tacinha trofeu={{ ...peca, ganhou: erguida }} /></span> : <canvas ref={tela} aria-hidden />}
      {erguida ? (
        <div ref={pe} className="cf-palco-pe" data-fora aria-live="polite">{children}</div>
      ) : (
        <div ref={pe} className="cf-palco-pe">
          {antes}
          {/* Clique sem toque é teclado ou leitor de tela: ergue direto. */}
          <button type="button" className="cf-erguer" onClick={(e) => { if (e.detail === 0) erguer(); }}><span>{calmo ? "Erguer a taça" : "Segure para erguer"}</span></button>
        </div>
      )}
      <div className="cf-palco-alto" data-fora>
        <button type="button" onClick={() => { ligarSom(!comSom); setComSom(!comSom); }} aria-label={comSom ? "Desligar o som" : "Ligar o som"}>{comSom ? <Volume2 aria-hidden /> : <VolumeX aria-hidden />}</button>
        <button type="button" onClick={fechar} aria-label="Fechar"><X aria-hidden /></button>
      </div>
    </div>
  );
}
