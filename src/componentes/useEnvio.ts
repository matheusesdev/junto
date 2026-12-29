import { unstable_isUnrecognizedActionError } from "next/navigation";
import { useState } from "react";
import { confirmar } from "./Confirmacao";

/** Em que pé está o envio, para o botão mostrar. */
export type Fase = "indo" | "ok" | "erro" | undefined;

/** A página ficou aberta enquanto uma versão nova entrava no ar, e o servidor não conhece mais o que ela pede. */
export const ANTIGA = "O Juntô acabou de ser atualizado. Recarregue a página, ou feche e abra o Juntô, e tente de novo.";
/** O texto certo para um envio que falhou: `outro`, a não ser que a página seja antiga. */
export const motivo = (e: unknown, outro: string) => (unstable_isUnrecognizedActionError(e) ? ANTIGA : outro);

/** A mensagem para quando o pedido nem saiu do aparelho. Outros erros (e a troca de página, que também chega assim) seguem o caminho deles. */
export const semInternet = (e: unknown): string => {
  if (unstable_isUnrecognizedActionError(e)) return ANTIGA;
  if (e instanceof TypeError) return "Não foi. Verifique a internet e tente de novo.";
  throw e;
};

/** Quanto o botão fica com o "deu certo" antes de a janela fechar. */
export const PAUSA_DO_OK = 900;
export const pausa = () => new Promise((r) => setTimeout(r, PAUSA_DO_OK));

/** Envia uma ação que devolve a mensagem de erro (ou null), sem deixar tocar duas vezes.
 *
 * Deu certo, e a pessoa precisa ver isso. `aviso` diz como:
 * - sem `aviso`: o botão pulsa (`fase` "ok") e só então `enviar` devolve true, para a janela fechar;
 * - um texto: para quando o botão some junto com o que mudou. Aparece um aviso curto;
 * - null: a próxima tela já conta o que houve. */
export function useEnvio() {
  const [fase, setFase] = useState<Fase>();
  const [erro, setErro] = useState<string | null>(null);
  async function enviar(acao: () => Promise<string | null>, aviso?: string | null): Promise<boolean> {
    setFase("indo");
    setErro(null);
    const r = await acao().catch((e) => motivo(e, "Não foi salvo. Verifique a internet e tente de novo."));
    if (r !== null) {
      setErro(r);
      setFase("erro");
      return false;
    }
    if (aviso === undefined) {
      setFase("ok");
      navigator.vibrate?.(12);
      await pausa();
      // A janela some ainda com o "deu certo", sem o texto de antes piscar no meio.
      setTimeout(() => setFase((f) => (f === "ok" ? undefined : f)), 400);
      return true;
    }
    if (aviso) confirmar(aviso);
    setFase(undefined);
    return true;
  }
  return { fase, enviando: fase === "indo" || fase === "ok", erro, setErro, enviar };
}
