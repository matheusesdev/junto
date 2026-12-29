"use client";

import { LifeBuoy, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { convidarParDe, excluirPessoa, mandarAjuda } from "@/app/painel/acoes";
import { avisar } from "./Aviso";
import { motivo as porQue } from "../useEnvio";

/** Uma ação da ficha: em que pé está e o que deu errado. */
function useAcao() {
  const [indo, setIndo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const fazer = async (acao: () => Promise<string | null>, bom: string) => {
    setIndo(true);
    setErro(null);
    const erro = await acao().catch((e) => porQue(e, "Não foi. Verifique a internet e tente de novo."));
    setIndo(false);
    setErro(erro);
    if (!erro) avisar(bom);
    return !erro;
  };
  return { indo, erro, setErro, fazer };
}
const Erro = ({ children }: { children: string | null }) => <p role="alert" className={children ? "pn-erro" : "ct-oculto"}>{children}</p>;

export function Ajudar({ id }: { id: number }) {
  const { indo, erro, fazer } = useAcao();
  return (
    <div className="pn-cuidar">
      <p className="pn-nota">Para quem não consegue entrar. O e-mail leva à tela de criar uma senha nova.</p>
      <button type="button" className="pn-claro" disabled={indo} onClick={() => fazer(() => mandarAjuda(id), "E-mail de ajuda enviado.")}><LifeBuoy aria-hidden />{indo ? "Enviando…" : "Mandar ajuda para entrar"}</button>
      <Erro>{erro}</Erro>
    </div>
  );
}

/** `enviado`: para onde foi o convite que está aberto. */
export function ConvidarPar({ id, enviado }: { id: number; enviado: string | null }) {
  const { indo, erro, setErro, fazer } = useAcao();
  const [email, setEmail] = useState(enviado ?? "");
  const deNovo = enviado !== null && email.trim().toLowerCase() === enviado;
  return (
    <form className="pn-cuidar" onSubmit={(e) => {
      e.preventDefault();
      if (!email.trim()) return setErro("Escreva o e-mail do par.");
      fazer(() => convidarParDe(id, email), "Convite enviado.");
    }}>
      <label htmlFor="par">E-mail do par</label>
      <input id="par" type="email" inputMode="email" autoComplete="off" maxLength={254} value={email} disabled={indo} onChange={(e) => { setEmail(e.target.value); setErro(null); }} />
      <p className="pn-nota">O convite vai em nome desta pessoa. Os dois ficam juntos quando o par aceitar.</p>
      <button type="submit" className="pn-claro" disabled={indo}><Send aria-hidden />{indo ? "Enviando…" : deNovo ? "Mandar de novo" : "Mandar convite"}</button>
      <Erro>{erro}</Erro>
    </form>
  );
}

type Par = { id: number; nome: string; dono: boolean } | null;
export function Excluir({ id, nome, dono, par }: { id: number; nome: string; dono: boolean; par: Par }) {
  const router = useRouter();
  const { indo, erro, setErro, fazer } = useAcao();
  const [osDois, setOsDois] = useState(par !== null);
  const [digitado, setDigitado] = useState("");
  const [motivo, setMotivo] = useState("");
  const titulo = <h2><Trash2 aria-hidden className="is-rosa" />Excluir</h2>;
  if (dono || par?.dono) return <section className="pn-cartao">{titulo}<p className="pn-nota">{dono ? "Esta conta cuida do Juntô" : "O par desta conta cuida do Juntô"} e não pode ser excluída por aqui.</p></section>;
  return (
    <section className="pn-cartao">
      {titulo}
      <form className="pn-cuidar" onSubmit={async (e) => {
        e.preventDefault();
        if (!motivo.trim()) return setErro("Escreva o motivo. Ele vai no e-mail para a pessoa.");
        if (!digitado.trim()) return setErro(`Para confirmar, digite ${nome}.`);
        if (await fazer(() => excluirPessoa(id, { osDois, nome: digitado, motivo }), osDois ? "Casal excluído." : "Conta excluída.")) router.replace("/painel/pessoas");
      }}>
        {par && (
          <fieldset className="pn-quem" disabled={indo}>
            <legend>Quem sai</legend>
            <label><input type="radio" name="quem" checked={osDois} onChange={() => setOsDois(true)} /><span><b>O casal inteiro</b><small>{nome} e {par.nome}</small></span></label>
            <label><input type="radio" name="quem" checked={!osDois} onChange={() => setOsDois(false)} /><span><b>Só {nome}</b><small>{par.nome} continua, sem par</small></span></label>
          </fieldset>
        )}
        <div className="pn-pares">
          <div><label htmlFor="motivo">Motivo</label><input id="motivo" autoComplete="off" maxLength={300} placeholder="Ex.: você pediu para apagar" value={motivo} disabled={indo} onChange={(e) => { setMotivo(e.target.value); setErro(null); }} /></div>
          <div><label htmlFor="confirma">Digite {nome} para confirmar</label><input id="confirma" autoComplete="off" maxLength={100} value={digitado} disabled={indo} onChange={(e) => { setDigitado(e.target.value); setErro(null); }} /></div>
        </div>
        <p className="pn-nota">Não dá para desfazer: some tudo o que {osDois ? "é dos dois" : "é da pessoa"}. Quem sai recebe um e-mail com o motivo.</p>
        <button type="submit" className="pn-perigo" disabled={indo}><Trash2 aria-hidden />{indo ? "Excluindo…" : osDois ? "Excluir o casal" : "Excluir a conta"}</button>
        <Erro>{erro}</Erro>
      </form>
    </section>
  );
}
