import { useState } from "react";

/** Envia uma ação que devolve a mensagem de erro (ou null), sem deixar tocar duas vezes. */
export function useEnvio() {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  async function enviar(acao: () => Promise<string | null>): Promise<boolean> {
    setEnviando(true);
    setErro(null);
    const r = await acao().catch(() => "Não foi salvo. Verifique a internet e tente de novo.");
    setErro(r);
    setEnviando(false);
    return r === null;
  }
  return { enviando, erro, setErro, enviar };
}
