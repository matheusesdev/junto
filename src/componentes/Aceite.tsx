import Link from "next/link";
import { aceitarTermos, sair } from "@/app/acoes";
import { mudancasDesde } from "@/lib/termos";
import { Formulario } from "./Formulario";
import { Porta } from "./Porta";

/** Para quem já tinha conta quando os termos chegaram, ou mudaram. `antes` é a última versão que a pessoa aceitou. */
export function Aceite({ antes }: { antes: string | null }) {
  return (
    <Porta titulo={antes ? "Nosso texto mudou" : "Antes de continuar"} texto={antes ? "Você já tinha aceitado a versão anterior. Veja o que mudou e aceite a nova para continuar." : "Leia os Termos de uso e a Política de privacidade e aceite para continuar. O que você já guardou segue como está."}>
      {antes ? (
        <>
          <ul className="cf-mudou">{mudancasDesde(antes).map((m) => <li key={m}>{m}</li>)}</ul>
          <p className="cf-dica">O texto completo está na <a className="cf-link" href="/privacidade" target="_blank">Política de privacidade</a> e nos <a className="cf-link" href="/termos" target="_blank">Termos de uso</a>.</p>
          <Formulario acao={aceitarTermos} campos={[]} botao="Li e aceito" enviando="Salvando…" />
        </>
      ) : <Formulario acao={aceitarTermos} conferir="aceite" caixas campos={[]} botao="Aceitar e continuar" enviando="Salvando…" />}
      <p className="cf-dica">Não quer aceitar? Você pode <a className="cf-link" href="/meus-dados" download>baixar seus dados</a> e <Link className="cf-link" href="/apagar-conta">apagar a conta</Link>.</p>
      <form action={sair}><button type="submit" className="cf-link">Sair</button></form>
    </Porta>
  );
}
