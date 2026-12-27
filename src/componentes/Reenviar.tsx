"use client";

import { useEffect, useState } from "react";
import { reenviarCodigo } from "@/app/acoes";
import { useEnvio } from "./useEnvio";

/** Pede outro código, com um minuto de espera entre um e outro. */
export function Reenviar() {
  const [faltam, setFaltam] = useState(60);
  const [foi, setFoi] = useState(false);
  const { enviando, erro, enviar } = useEnvio();
  useEffect(() => {
    if (faltam <= 0) return;
    const t = setTimeout(() => setFaltam(faltam - 1), 1000);
    return () => clearTimeout(t);
  }, [faltam]);
  return (
    <div className="cf-reenviar">
      {foi && !erro && <p role="status">Mandamos outro código. O anterior não vale mais.</p>}
      <p className="cf-erro" role="alert">{erro}</p>
      {faltam > 0 ? <p className="cf-dica">Dá para pedir outro código em {faltam} s</p> : (
        <button type="button" className="cf-link" disabled={enviando} onClick={async () => { setFoi(false); if (await enviar(reenviarCodigo, null)) { setFoi(true); setFaltam(60); } }}>{enviando ? "Enviando…" : "Mandar outro código"}</button>
      )}
    </div>
  );
}
