"use client";

export default function Erro({ reset }: { reset: () => void }) {
  return (
    <main className="porta">
      <h1>Não deu para carregar</h1>
      <p>Verifique sua internet e tente de novo. O que vocês já marcaram continua salvo.</p>
      <button className="botao" onClick={reset}>Tentar de novo</button>
    </main>
  );
}
