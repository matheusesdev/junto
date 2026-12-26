"use client";

import { PressButton } from "@/componentes/easyui/PressButton";

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main className="ct-abertura cf-porta">
      <div className="ct-abertura-miolo">
        <h1 className="ct-chamada">Não deu para carregar</h1>
        <p className="ct-abertura-sub">Verifique sua internet e tente de novo. O que vocês já marcaram continua salvo.</p>
        <PressButton size="lg" onClick={reset}>Tentar de novo</PressButton>
      </div>
    </main>
  );
}
