"use client";

import { fecharPassos } from "@/app/acoes";
import { useEnvio } from "./useEnvio";

export function FecharPassos() {
  const { enviando, erro, enviar } = useEnvio();
  return (
    <>
      <button type="button" className="cf-link" disabled={enviando} onClick={() => enviar(fecharPassos, "Os primeiros passos saíram da tela")}>Não mostrar mais</button>
      {erro && <p className="cf-erro" role="alert">{erro}</p>}
    </>
  );
}
