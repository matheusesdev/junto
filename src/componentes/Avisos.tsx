"use client";

import { useEffect, useState } from "react";
import { desligarAvisos, ligarAvisos } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";
import { motivo, pausa, type Fase } from "./useEnvio";

type Estado = "lendo" | "desligado" | "ligado" | "bloqueado" | "instalar" | "sem";

const temSuporte = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const ehApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const inscricao = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription() ?? null;

/** Ao abrir o site, liga a inscrição deste aparelho à sessão atual (ela pode ter mudado). */
export function RenovarAvisos() {
  useEffect(() => {
    if (!temSuporte() || Notification.permission !== "granted") return;
    inscricao().then((s) => s && ligarAvisos(JSON.parse(JSON.stringify(s)), false)).catch(() => {});
  }, []);
  return null;
}

export function Avisos({ chave, par }: { chave: string; par: string }) {
  const [estado, setEstado] = useState<Estado>("lendo");
  const [fase, setFase] = useState<Fase>();
  const deuCerto = async (agora: Estado) => {
    setFase("ok");
    navigator.vibrate?.(12);
    await pausa();
    setEstado(agora);
  };
  const [recado, setRecado] = useState("");

  useEffect(() => {
    (async (): Promise<Estado> => {
      if (!temSuporte()) return ehApple() ? "instalar" : "sem";
      if (Notification.permission === "denied") return "bloqueado";
      return Notification.permission === "granted" && (await inscricao()) ? "ligado" : "desligado";
    })().catch((): Estado => "sem").then(setEstado);
  }, []);

  async function trocar() {
    setFase("indo");
    setRecado("");
    try {
      if (estado === "ligado") {
        const s = await inscricao();
        if (s) {
          await desligarAvisos(s.endpoint);
          await s.unsubscribe();
        }
        await deuCerto("desligado");
      } else {
        // Primeiro a permissão: o iPhone só pergunta se ela vier direto do toque.
        const permissao = await Notification.requestPermission();
        if (permissao !== "granted") return setEstado(permissao === "denied" ? "bloqueado" : "desligado");
        await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" });
        const registro = await navigator.serviceWorker.ready;
        const s = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave });
        if (!(await ligarAvisos(JSON.parse(JSON.stringify(s)), true))) {
          await s.unsubscribe();
          throw new Error("recusado");
        }
        setRecado("Um aviso de teste está chegando.");
        await deuCerto("ligado");
      }
    } catch (e) {
      setRecado(motivo(e, "Não deu certo. Verifique a internet e tente de novo."));
    } finally {
      setFase(undefined);
    }
  }

  const texto = {
    lendo: `Receba uma notificação quando ${par} guardar, mesmo com o Juntô fechado.`,
    desligado: `Receba uma notificação quando ${par} guardar, mesmo com o Juntô fechado.`,
    ligado: `Este aparelho avisa quando ${par} guardar.`,
    bloqueado: "As notificações do Juntô estão bloqueadas neste aparelho. Libere nas configurações do navegador ou do celular e abra esta tela de novo.",
    instalar: "No iPhone, os avisos só funcionam pelo ícone na tela de início. No Safari, toque em Compartilhar, depois em Adicionar à Tela de Início, e abra o Juntô por lá.",
    sem: "Este navegador não recebe avisos. Tente pelo Chrome ou pelo Safari do celular.",
  }[estado];

  return (
    <section className="ct-cartao is-claro cf-avisos" id="avisos">
      <h2 className="ct-h2">Avisos no celular</h2>
      <p>{texto}</p>
      {(estado === "lendo" || estado === "desligado" || estado === "ligado") && (
        <PressButton size="lg" variant={estado === "ligado" ? "outline" : "primary"} fase={fase} feito={estado === "ligado" ? "Avisos desligados!" : "Avisos ligados!"} disabled={estado === "lendo"} onClick={trocar}>
          {estado === "ligado" ? "Desligar avisos" : "Ligar avisos"}
        </PressButton>
      )}
      <p className="cf-dica" role="status">{recado}</p>
    </section>
  );
}
