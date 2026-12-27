"use client";

import { Mail, MailOpen } from "lucide-react";
import { useState } from "react";
import { apagarBilhete, salvarBilhete, surpresaVista } from "@/app/acoes";
import { BILHETE_MAXIMO, type Parte } from "@/lib/marcos";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";

/** `texto` é null no que ainda está lacrado para mim. */
export type Carta = { id: string; parte: Parte; meu: boolean; texto: string | null; lido: boolean; quem: string; quando: string };

const AONDE: Record<Parte, string> = { 25: "a um quarto do caminho", 50: "à metade do caminho", 75: "a três quartos do caminho", 100: "à meta" };

function Escrever({ base, parte, par, carta: atual, pronto }: { base: number; parte: Parte; par: string; carta: Carta | null; pronto: () => void }) {
  // Como estava ao abrir: o recém-lacrado não ganha o "Rasgar" enquanto o botão confirma.
  const [carta] = useState(atual);
  const [texto, setTexto] = useState(carta?.texto ?? "");
  const [rasgando, setRasgando] = useState(false);
  const { fase, enviando, erro, setErro, enviar } = useEnvio();
  const apagar = useEnvio();
  return (
    <form className="cf-form" onSubmit={async (e) => {
      e.preventDefault();
      if (!texto.trim()) return setErro("Escreva alguma coisa no bilhete.");
      if (await enviar(() => salvarBilhete({ base, parte, texto }))) pronto();
    }}>
      <div className="ct-campo">
        <label htmlFor="bilhete">Seu bilhete para {par}</label>
        <textarea id="bilhete" className="cf-folha" rows={7} value={texto} maxLength={BILHETE_MAXIMO} autoCapitalize="sentences" placeholder="Quando você ler isto…" onChange={(e) => { setErro(null); setTexto(e.target.value); }} />
        <p className="cf-dica">{texto.length > BILHETE_MAXIMO - 100 ? `Cabem mais ${BILHETE_MAXIMO - texto.length} letras.` : `${par} vai saber que existe um bilhete, mas não o que está escrito.`}</p>
      </div>
      <p className="cf-erro" role="alert">{erro ?? apagar.erro}</p>
      <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Lacrando…" feito="Lacrado!">Lacrar o bilhete</PressButton>
      {carta && (
        <button type="button" className="cf-link" disabled={enviando || apagar.enviando} onClick={async () => { if (!rasgando) return setRasgando(true); if (await apagar.enviar(() => apagarBilhete(carta.id), "Bilhete rasgado")) pronto(); }}>
          {apagar.enviando ? "Rasgando…" : rasgando ? "Rasgar mesmo? Não dá para recuperar" : "Rasgar este bilhete"}
        </button>
      )}
    </form>
  );
}

/** Os bilhetes de um ponto do caminho: o que escrevi, o que me espera e o que já abriu. */
export function Bilhetes({ base, parte, chegou, par, cartas }: { base: number; parte: Parte; chegou: boolean; par: string; cartas: Carta[] }) {
  const [janela, setJanela] = useState<"escrever" | Carta | null>(null);
  const meu = cartas.find((c) => c.meu) ?? null;
  const dele = cartas.find((c) => !c.meu) ?? null;
  const aberta = janela && janela !== "escrever" ? janela : null;
  const ler = (c: Carta) => {
    setJanela(c);
    if (!c.meu && !c.lido) surpresaVista("bilhete", c.id).catch(() => {});
  };
  return (
    <div className="cf-bilhetes">
      {dele && (dele.texto === null
        ? <p><Mail aria-hidden /> <span>Tem um bilhete de {par} aqui</span></p>
        : <button type="button" className="cf-link" onClick={() => ler(dele)}><MailOpen aria-hidden /> <span>Ler o bilhete de {par}</span></button>)}
      {meu && (chegou || meu.lido
        ? <button type="button" className="cf-link" onClick={() => ler(meu)}><MailOpen aria-hidden /> <span>Seu bilhete, {meu.lido ? "já lido" : "ainda não lido"}</span></button>
        : <button type="button" className="cf-link" onClick={() => setJanela("escrever")}><Mail aria-hidden /> <span>Seu bilhete, lacrado</span></button>)}
      {!meu && !chegou && <button type="button" className="cf-link" onClick={() => setJanela("escrever")}><Mail aria-hidden /> <span>Escrever bilhete</span></button>}
      <SettleModal open={janela !== null} onClose={() => setJanela(null)}
        title={aberta ? (aberta.meu ? `Seu bilhete para ${par}` : `Bilhete de ${par}`) : `Para abrir em ${parte}%`}
        description={aberta ? undefined : `${par} só consegue ler quando vocês chegarem ${AONDE[parte]}.`}>
        {aberta ? (
          <div className="cf-form">
            <blockquote className="cf-carta"><p>{aberta.texto}</p><footer>{aberta.quem}, {aberta.quando}</footer></blockquote>
            <PressButton size="lg" fullWidth onClick={() => setJanela(null)}>Fechar</PressButton>
          </div>
        ) : janela && <Escrever base={base} parte={parte} par={par} carta={meu} pronto={() => setJanela(null)} />}
      </SettleModal>
    </div>
  );
}
