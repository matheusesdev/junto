"use client";

import { PressButton } from "@/componentes/easyui/PressButton";

// Só o começo do endereço: o de um convite traz o segredo dele.
const relatar = (codigo = "") => location.assign(`/problema?${new URLSearchParams({ tela: `/${location.pathname.split("/")[1]}`, erro: codigo })}`);

export default function Erro({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="ct-abertura cf-porta">
      <div className="ct-abertura-miolo">
        <h1 className="ct-chamada">Não deu para carregar</h1>
        <p className="ct-abertura-sub">Verifique sua internet e tente de novo. O que vocês já marcaram continua salvo.</p>
        <PressButton size="lg" onClick={reset}>Tentar de novo</PressButton>
        <button type="button" className="cf-link" onClick={() => relatar(error.digest)}>Contar um problema</button>
      </div>
    </main>
  );
}
