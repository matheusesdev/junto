import { UserRoundX } from "lucide-react";
import Link from "next/link";
import { entrarComOutra } from "@/app/painel/acoes";

/** Antes era um 404, e o próprio dono achava que o painel não existia quando a conta do par estava aberta. */
export function OutraConta({ nome }: { nome: string }) {
  return (
    <form className="pn-abrir" action={entrarComOutra}>
      <span className="pn-cadeado"><UserRoundX aria-hidden /></span>
      <h1>Esta não é a conta do dono</h1>
      <p>Neste aparelho, o Juntô está aberto na conta de {nome}. O painel só abre na conta de quem cuida do Juntô.</p>
      <button className="pn-forte" type="submit">Entrar com outra conta</button>
      <Link href="/">Voltar para o Juntô</Link>
    </form>
  );
}
