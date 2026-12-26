"use client";

import { X } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";
import { AccessibleDialog } from "./easyui/AccessibleDialog";

/** `parada`: não passa sozinha. */
export type Tela = { id: string; cor: "cobre" | "noite" | "creme"; conteudo: ReactNode; parada?: boolean };

/** Telas cheias que passam sozinhas. Tocar avança, tocar na esquerda volta, segurar pausa. */
export function Historias({ aberta, fechar, rotulo, telas, inicio = 0 }: { aberta: boolean; fechar: () => void; rotulo: string; telas: Tela[]; inicio?: number }) {
  return (
    <AccessibleDialog open={aberta} onOpenChange={(a) => !a && fechar()} label={rotulo} closeOnOutsidePress={false}
      positionClassName="fixed inset-0 z-50" backdropClassName="bg-black" className="cf-cerimonia">
      {aberta && <Miolo telas={telas} inicio={inicio} fechar={fechar} />}
    </AccessibleDialog>
  );
}

function Miolo({ telas, inicio, fechar }: { telas: Tela[]; inicio: number; fechar: () => void }) {
  const [i, setI] = useState(Math.min(inicio, telas.length - 1));
  const [pausada, setPausada] = useState(false);
  const [desde, setDesde] = useState(0);
  // Uma foto pode sair do álbum com ele aberto.
  const n = Math.min(i, telas.length - 1);
  const ultima = n === telas.length - 1;
  const ir = (para: number) => setI(Math.max(0, Math.min(telas.length - 1, para)));
  const tela = telas[n];
  return (
    <div
      className={`cf-historias is-${tela.cor}${pausada ? " is-pausada" : ""}`}
      onKeyDown={(e) => { if (e.key === "ArrowRight") ir(n + 1); if (e.key === "ArrowLeft") ir(n - 1); }}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button, a")) { setPausada(true); setDesde(e.timeStamp); } }}
      onPointerCancel={() => { setPausada(false); setDesde(0); }}
      onPointerUp={(e) => {
        if (!desde) return;
        setPausada(false);
        setDesde(0);
        // Segurou para ler: soltar só continua.
        if (e.timeStamp - desde > 350 || (e.target as HTMLElement).closest("button, a")) return;
        const caixa = e.currentTarget.getBoundingClientRect();
        ir(e.clientX - caixa.left < caixa.width * 0.32 ? n - 1 : n + 1);
      }}
    >
      <div key={tela.id} className="cf-historia" aria-live="polite">{tela.conteudo}</div>
      <div className="cf-historias-alto">
        <div className="cf-historias-barras" aria-hidden>
          {telas.map((t, k) => (
            <span key={t.id}><i key={String(k === n)} className={k < n ? "is-passou" : k === n ? "is-agora" : undefined}
              style={tela.parada || ultima ? ({ animation: "none", transform: k <= n ? "none" : undefined } as CSSProperties) : undefined}
              onAnimationEnd={() => { if (k === n && !ultima) ir(n + 1); }} /></span>
          ))}
        </div>
        <button type="button" onClick={fechar} aria-label="Fechar"><X aria-hidden /></button>
      </div>
      {/* Para teclado e leitor de tela, que não tocam nas bordas */}
      <div className="cf-historias-passos">
        <button type="button" onClick={() => ir(n - 1)} disabled={n === 0}>Anterior</button>
        <button type="button" onClick={() => ir(n + 1)} disabled={ultima}>Próxima</button>
      </div>
    </div>
  );
}
