import Link from "next/link";
import { aceitarTermos, sair } from "@/app/acoes";
import { Formulario } from "./Formulario";
import { Porta } from "./Porta";

/** Para quem já tinha conta quando os termos chegaram, ou mudaram. */
export function Aceite() {
  return (
    <Porta titulo="Antes de continuar" texto="Leia os Termos de uso e a Política de privacidade e aceite para continuar. O que você já guardou segue como está.">
      <Formulario acao={aceitarTermos} conferir="aceite" caixas campos={[]} botao="Aceitar e continuar" enviando="Salvando…" />
      <p className="cf-dica">Não quer aceitar? Você pode <a className="cf-link" href="/meus-dados" download>baixar seus dados</a> e <Link className="cf-link" href="/apagar-conta">apagar a conta</Link>.</p>
      <form action={sair}><button type="submit" className="cf-link">Sair</button></form>
    </Porta>
  );
}
