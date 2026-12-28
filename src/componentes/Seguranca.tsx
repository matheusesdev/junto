"use client";

import { Archive, FileText, Table2 } from "lucide-react";
import { useState } from "react";
import { criarCodigo } from "@/app/acoes";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";

/** Código para trocar a senha esquecida (só para quem não tem e-mail; nele, `temCodigo` é null) e o relatório dos dois em planilha ou PDF. */
export function Seguranca({ temCodigo, copia }: { temCodigo: boolean | null; copia: { ultima: string | null } | null }) {
  const [aberta, setAberta] = useState(false);
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const { fase, erro, enviar } = useEnvio();
  const abrir = () => { setSenha(""); setCodigo(null); setCopiado(false); setAberta(true); };
  return (
    <section className="ct-cartao is-claro cf-avisos" id="relatorios">
      {temCodigo !== null && <>
      <h2 className="ct-h2">Se esquecer a senha</h2>
      <p>{temCodigo || codigo ? "Você já tem um código de recuperação. Se perdeu, crie outro: o anterior para de valer." : "Crie um código de recuperação agora e guarde fora do Juntô. É ele que troca a sua senha se você esquecer."}</p>
      <PressButton size="lg" variant={temCodigo ? "outline" : "primary"} onClick={abrir}>{temCodigo ? "Criar outro código" : "Criar meu código"}</PressButton>
      <hr className="cf-corte" />
      </>}
      <h2 className="ct-h2">Relatório de vocês</h2>
      <p>Painel com gráficos, placar, troféus e tudo o que já foi guardado.</p>
      <div className="cf-baixar-dois">
        <a className="cf-baixar" href="/copia/pdf" download><FileText aria-hidden /> PDF</a>
        <a className="cf-baixar" href="/copia" download><Table2 aria-hidden /> Planilha</a>
      </div>
      {copia && (
        <>
          <hr className="cf-corte" />
          <h2 className="ct-h2">Cópia de segurança</h2>
          <p>Todo dia o Juntô guarda sozinho uma cópia de tudo, com as fotos do caminho, em outro lugar. {copia.ultima ? `A última é de ${copia.ultima}. Você também pode baixar uma, só de vocês, quando quiser.` : "A primeira sai na próxima hora cheia, entre 8h e 22h."}</p>
          <a className="cf-baixar" href="/copia/completa" download><Archive aria-hidden /> Baixar uma cópia agora</a>
        </>
      )}
      <SettleModal open={aberta} onClose={() => setAberta(false)} title={codigo ? "Guarde este código" : "Código de recuperação"}
        description={codigo ? "Ele não aparece de novo. Tire um print ou anote num lugar seguro." : "Digite a sua senha para confirmar que é você."}>
        {codigo ? (
          <div className="cf-form">
            <output className="cf-codigo">{codigo}</output>
            <PressButton size="lg" fullWidth variant="outline" fase={copiado ? "ok" : undefined} feito="Copiado!" onClick={() => navigator.clipboard.writeText(codigo).then(() => { setCopiado(true); setTimeout(() => setCopiado(false), 1800); }).catch(() => {})}>Copiar</PressButton>
            <PressButton size="lg" fullWidth onClick={() => setAberta(false)}>Já guardei</PressButton>
          </div>
        ) : (
          <form className="cf-form" onSubmit={(e) => {
            e.preventDefault();
            enviar(async () => {
              const r = await criarCodigo(senha);
              if (!r.ok) return r.erro;
              setCodigo(r.valor);
              return null;
            }, null);
          }}>
            <div className="ct-campo">
              <label htmlFor="senha-atual">Sua senha</label>
              <div className="cf-entrada"><input id="senha-atual" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} /></div>
            </div>
            <p className="cf-erro" role="alert">{erro}</p>
            <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Criando…" disabled={!senha}>Criar código</PressButton>
          </form>
        )}
      </SettleModal>
    </section>
  );
}
