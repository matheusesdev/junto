"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { anotarRetirada, apagarRetirada, conferirDinheiro } from "@/app/acoes";
import { comparar, situacao } from "@/lib/pote";
import { reais } from "@/lib/regras";
import { Carinha } from "./Carinha";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";
import { useReais } from "./useReais";

type Saida = { id: string; quem: string; dono: number; valor: number; motivo: string; quando: string };
type Ultima = { quem: string; valor: number; esperado: number; quando: string; desteMes: boolean };
type Props = {
  saldo: number;
  guardado: number;
  retirado: number;
  retiradas: Saida[];
  quantas: number;
  ultima: Ultima | null;
  objetivo: { nome: string; tevePassados: boolean } | null;
};

function Conferir({ pronto, retirar }: { pronto: () => void; retirar: (valor: number) => void }) {
  const { valor, texto, campo, digitar } = useReais(null);
  const { enviando, erro, setErro, enviar } = useEnvio();
  const [resultado, setResultado] = useState<ReturnType<typeof comparar> | null>(null);
  const router = useRouter();

  if (resultado)
    return (
      <div className="cf-mandou" role="status">
        <Carinha feliz={resultado.tipo !== "falta"} />
        <p className="cf-premio">{resultado.frase}{resultado.tipo === "bateu" && "!"}</p>
        {resultado.tipo === "bateu" && <p>O que vocês marcaram está mesmo guardado.</p>}
        {resultado.tipo === "falta" && <p>Pode ser uma bolinha marcada antes de guardar o dinheiro, ou uma saída que ninguém anotou.</p>}
        {resultado.tipo === "sobra" && <p>Pode ser rendimento da conta, ou dinheiro guardado sem marcar a bolinha.</p>}
        {resultado.tipo === "falta" && <PressButton size="lg" fullWidth onClick={() => retirar(resultado.quanto)}>Anotar uma retirada</PressButton>}
        {resultado.tipo === "sobra" && <PressButton size="lg" fullWidth onClick={() => { pronto(); router.push("/"); }}>Ver minha cartela</PressButton>}
        <PressButton size="lg" fullWidth variant={resultado.tipo === "bateu" ? "primary" : "outline"} onClick={pronto}>{resultado.tipo === "bateu" ? "Fechar" : "Resolver depois"}</PressButton>
      </div>
    );
  return (
    <form className="cf-form" onInput={() => setErro(null)} onSubmit={(e) => {
      e.preventDefault();
      if (valor === null) return setErro("Digite quanto há. Se não houver nada, digite 0.");
      enviar(async () => {
        const r = await conferirDinheiro(valor);
        if (!r.ok) return r.erro;
        setResultado(comparar(r.valor));
        return null;
      });
    }}>
      <div className="ct-campo">
        <label htmlFor="contado">Quanto há de verdade</label>
        <div className="cf-entrada">
          <span aria-hidden>R$</span>
          <input ref={campo} id="contado" inputMode="numeric" autoComplete="off" value={texto} onChange={digitar} />
        </div>
      </div>
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? "Conferindo…" : "Conferir"}</PressButton>
    </form>
  );
}

function Retirar({ inicial, saldo, objetivo, pronto }: { inicial: number | null; saldo: number; objetivo: Props["objetivo"]; pronto: () => void }) {
  const { valor, texto, campo, digitar } = useReais(inicial);
  const [motivo, setMotivo] = useState("");
  const [destino, setDestino] = useState<"objetivo" | "outra" | null>(null);
  const { enviando, erro, setErro, enviar } = useEnvio();
  return (
    <form className="cf-form" onInput={() => setErro(null)} onSubmit={async (e) => {
      e.preventDefault();
      if (!valor) return setErro("Digite quanto saiu.");
      if (valor > saldo) return setErro(`O pote tem ${reais(saldo)}. Não dá para tirar mais do que isso.`);
      if (!motivo.trim()) return setErro("Escreva para que foi.");
      if (objetivo && !destino) return setErro("Escolha se foi gasto no objetivo ou em outra coisa.");
      if (await enviar(() => anotarRetirada({ valor, motivo, doObjetivo: destino === "objetivo" }))) pronto();
    }}>
      <div className="ct-campo">
        <label htmlFor="saiu">Quanto saiu</label>
        <div className="cf-entrada">
          <span aria-hidden>R$</span>
          <input ref={campo} id="saiu" inputMode="numeric" autoComplete="off" value={texto} onChange={digitar} />
        </div>
      </div>
      <div className="ct-campo">
        <label htmlFor="motivo">Para que foi</label>
        <div className="cf-entrada"><input id="motivo" value={motivo} maxLength={60} autoComplete="off" autoCapitalize="sentences" placeholder="Passagens" onChange={(e) => setMotivo(e.target.value)} /></div>
      </div>
      {objetivo && (
        <div className="cf-destino">
          <div className="cf-escolha" role="group" aria-label="Onde foi gasto">
            <button type="button" aria-pressed={destino === "objetivo"} onClick={() => { setDestino("objetivo"); setErro(null); }}>No objetivo</button>
            <button type="button" aria-pressed={destino === "outra"} onClick={() => { setDestino("outra"); setErro(null); }}>Em outra coisa</button>
          </div>
          <p className="cf-dica" aria-live="polite">
            {destino === "objetivo" ? <>Já foi gasto em {objetivo.nome}{objetivo.tevePassados && ", ou em um objetivo anterior"}: a barra do objetivo não desce.</>
              : destino === "outra" ? <>A barra de {objetivo.nome} desce {valor ? reais(valor) : "esse valor"}.</>
              : <>O objetivo de agora é {objetivo.nome}.</>}
          </p>
        </div>
      )}
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? "Anotando…" : "Anotar retirada"}</PressButton>
    </form>
  );
}

/** O que há no pote de verdade: conferir com a conta e anotar o que saiu. */
export function Dinheiro({ saldo, guardado, retirado, retiradas, quantas, ultima, objetivo }: Props) {
  const [janela, setJanela] = useState<{ tipo: "conferir" } | { tipo: "retirar"; valor: number | null } | null>(null);
  const [desfazer, setDesfazer] = useState<Saida | null>(null);
  const { enviando, erro, setErro, enviar } = useEnvio();
  const fechar = () => setJanela(null);
  const r = ultima && situacao(ultima, saldo);
  return (
    <section className="ct-cartao is-claro cf-pilha cf-dinheiro" id="dinheiro">
      <h2 className="ct-h2">O dinheiro de verdade</h2>
      <p>Pelo Cofrinho, vocês têm que ter <b className="ct-acento">{reais(saldo)}</b> na conta ou no pote.{retirado > 0 && ` São ${reais(guardado)} guardados menos ${reais(retirado)} retirados.`}</p>
      {ultima && r && (
        <p className={`cf-conferido is-${r.tipo}`}>
          <b>{r.frase}.</b> {ultima.quem} contou {reais(ultima.valor)} em {ultima.quando}.
        </p>
      )}
      {!ultima?.desteMes && guardado > 0 && <p>{ultima ? "Este mês vocês ainda não conferiram." : "Uma vez por mês, contem o dinheiro e vejam se bate."}</p>}
      <div className="cf-baixar-dois">
        {guardado > 0 && <PressButton size="lg" variant={ultima?.desteMes ? "outline" : "primary"} onClick={() => setJanela({ tipo: "conferir" })}>{ultima?.desteMes ? "Conferir de novo" : "Conferir"}</PressButton>}
        {saldo > 0 && <PressButton size="lg" variant="outline" onClick={() => setJanela({ tipo: "retirar", valor: null })}>Anotar retirada</PressButton>}
      </div>
      {retiradas.length > 0 && (
        <>
          <hr className="cf-corte" />
          <h3 className="cf-subtitulo">{quantas > retiradas.length ? "Últimas retiradas" : "Retiradas"}</h3>
          <ul className="cf-saidas">
            {retiradas.map((s) => (
              <li key={s.id}>
                <span><b>{s.motivo}</b><small><span className={`cf-quem p${s.dono}`}>{s.quem}</span>, {s.quando}</small></span>
                <em>{reais(s.valor)}</em>
                <button type="button" className="cf-link" aria-label={`Desfazer a retirada de ${reais(s.valor)}, ${s.motivo}`} onClick={() => { setErro(null); setDesfazer(s); }}>Desfazer</button>
              </li>
            ))}
          </ul>
          {quantas > retiradas.length && <p className="ct-kpi-pe">As outras {quantas - retiradas.length} estão no relatório.</p>}
        </>
      )}

      <SettleModal open={janela?.tipo === "conferir"} onClose={fechar} title="Conferir o dinheiro" description="Abram o app do banco ou contem o pote. Digite o total, sem os centavos.">
        <Conferir pronto={fechar} retirar={(valor) => setJanela({ tipo: "retirar", valor })} />
      </SettleModal>
      <SettleModal open={janela?.tipo === "retirar"} onClose={fechar} title="Anotar retirada" description="As bolinhas continuam marcadas. O ranking e os troféus não mudam.">
        <Retirar inicial={janela?.tipo === "retirar" ? janela.valor : null} saldo={saldo} objetivo={objetivo} pronto={fechar} />
      </SettleModal>
      <SettleModal open={desfazer !== null} onClose={() => setDesfazer(null)} title="Desfazer esta retirada?" description={desfazer ? `${reais(desfazer.valor)}, ${desfazer.motivo}. O valor volta para o pote.` : undefined}
        footer={
          <>
            <PressButton size="lg" variant="outline" className="px-5" onClick={() => setDesfazer(null)}>Manter</PressButton>
            <PressButton size="lg" className="px-5" disabled={enviando} onClick={async () => { if (desfazer && (await enviar(() => apagarRetirada(desfazer.id)))) setDesfazer(null); }}>Desfazer</PressButton>
          </>
        }>
        {erro && <p className="cf-erro" role="alert">{erro}</p>}
      </SettleModal>
    </section>
  );
}
