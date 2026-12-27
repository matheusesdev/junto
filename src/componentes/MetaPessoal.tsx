"use client";

import { useState } from "react";
import { abrirProximaEtapa, apagarMinhaMeta, criarMinhaMeta, mudarMinhaMeta, terminarMinhaMeta } from "@/app/acoes";
import type { MetaFeita, MetaPessoal } from "@/lib/pessoal";
import { META_MAXIMA, milhar, reais } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { RocketPartyPopper } from "./easyui/RocketPartyPopper";
import { SettleModal } from "./easyui/SettleModal";
import { useEnvio } from "./useEnvio";
import { useReais } from "./useReais";

export function FormularioPessoal({ atual, pronto }: { atual?: Pick<MetaPessoal, "nome" | "valor" | "guardado">; pronto?: () => void }) {
  const [nome, setNome] = useState(atual?.nome ?? "");
  const { valor, texto, campo, digitar } = useReais(atual?.valor ?? null);
  const { fase, erro, setErro, enviar } = useEnvio();
  return (
    <form className="cf-form cf-pessoal" onSubmit={async (e) => {
      e.preventDefault();
      if (!nome.trim()) return setErro("Dê um nome à sua meta.");
      if (valor === null) return setErro("Digite quanto você quer guardar.");
      if (await enviar(() => (atual ? mudarMinhaMeta : criarMinhaMeta)({ nome, valor }), atual ? undefined : "Meta criada")) pronto?.();
    }}>
      <div className="ct-campo">
        <label htmlFor="mp-nome">Para que você está guardando?</label>
        <div className="cf-entrada"><input id="mp-nome" value={nome} maxLength={40} autoComplete="off" autoCapitalize="sentences" placeholder="Um curso, um presente" onChange={(e) => { setErro(null); setNome(e.target.value); }} /></div>
      </div>
      <div className="ct-campo">
        <label htmlFor="mp-valor">Quanto você quer guardar</label>
        <div className="cf-entrada"><span aria-hidden>R$</span><input ref={campo} id="mp-valor" inputMode="numeric" autoComplete="off" placeholder={milhar(2000)} value={texto} onChange={(e) => { setErro(null); digitar(e); }} /></div>
        <p className="cf-dica">{atual ? `Você já guardou ${reais(atual.guardado)}, e isso não muda.` : valor && valor > META_MAXIMA ? `Você completa em cartelas de até ${reais(META_MAXIMA)}, uma de cada vez.` : `A partir de ${reais(100)}, terminando em 0 ou 5.`}</p>
      </div>
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton type="submit" size="lg" fullWidth fase={fase} indo="Salvando…" feito="Salvo!">{atual ? "Salvar" : "Criar minha meta"}</PressButton>
    </form>
  );
}

/** O topo da meta em andamento: quanto já foi, o que falta e o próximo passo quando a cartela enche. */
export function ResumoPessoal({ meta: m }: { meta: MetaPessoal }) {
  const [janela, setJanela] = useState<"editar" | "apagar" | null>(null);
  const { fase, erro, enviar } = useEnvio();
  const parte = Math.min(1, m.guardado / m.valor);
  const chegou = m.guardado >= m.valor, cheia = m.bolinhas.every((b) => b.marcada);
  const fechar = () => setJanela(null);
  return (
    <section className="ct-cartao is-claro cf-pilha">
      {chegou && <RocketPartyPopper />}
      <h2 className="ct-h2">{m.nome}</h2>
      <div className="cf-toda">
        <p className="cf-andamento ct-num"><span><b className="ct-acento">{reais(m.guardado)}</b> de {reais(m.valor)}</span><span>{Math.floor(parte * 100)}%</span></p>
        <span className="cf-barra" aria-hidden><i style={{ width: `${parte * 100}%` }} /></span>
      </div>
      {chegou ? (
        <>
          <p><b>Você conseguiu!</b> Já dá para realizar.</p>
          <PressButton size="lg" fase={fase} onClick={() => enviar(terminarMinhaMeta, "Meta guardada nas alcançadas")}>Começar outra meta</PressButton>
        </>
      ) : cheia ? (
        <>
          <p><b>Cartela completa!</b> Faltam {reais(m.valor - m.guardado)} para a sua meta.</p>
          <PressButton size="lg" fase={fase} indo="Abrindo…" onClick={() => enviar(abrirProximaEtapa, "Cartela nova aberta")}>Abrir a próxima cartela</PressButton>
        </>
      ) : <p>Faltam {reais(m.valor - m.guardado)}. Não entra no pote nem no ranking.</p>}
      <p className="cf-erro" role="alert">{janela ? null : erro}</p>
      <div className="cf-baixar-dois">
        <button type="button" className="cf-link" onClick={() => setJanela("editar")}>Mudar nome ou valor</button>
        <button type="button" className="cf-link" onClick={() => setJanela("apagar")}>Apagar</button>
      </div>
      <SettleModal open={janela === "editar"} onClose={fechar} title="Sua meta pessoal"><FormularioPessoal atual={m} pronto={fechar} /></SettleModal>
      <SettleModal open={janela === "apagar"} onClose={fechar} size="sm" title={`Apagar “${m.nome}”?`} description="A cartela e o que você marcou nela somem do Juntô. Não dá para desfazer. O dinheiro continua onde você guardou."
        footer={<>
          <PressButton size="lg" variant="outline" className="px-5" onClick={fechar}>Manter</PressButton>
          <PressButton size="lg" className="px-5" fase={fase} indo="Apagando…" onClick={async () => { if (await enviar(() => apagarMinhaMeta(m.id), "Meta apagada")) fechar(); }}>Apagar</PressButton>
        </>}>
        {erro && <p className="cf-erro" role="alert">{erro}</p>}
      </SettleModal>
    </section>
  );
}

export function MetasFeitas({ metas }: { metas: (MetaFeita & { quando: string })[] }) {
  const { fase, erro, enviar } = useEnvio();
  const [qual, setQual] = useState<MetaFeita | null>(null);
  return (
    <section className="ct-cartao is-claro">
      <h2 className="ct-h2">Metas que você já alcançou</h2>
      <ul className="cf-feitas">
        {metas.map((m) => (
          <li key={m.id}><span><b>{m.nome}</b><small>{reais(m.valor)}, em {m.quando}</small></span><button type="button" className="cf-link" aria-label={`Apagar ${m.nome}`} onClick={() => setQual(m)}>Apagar</button></li>
        ))}
      </ul>
      <SettleModal open={qual !== null} onClose={() => setQual(null)} size="sm" title={`Apagar “${qual?.nome ?? ""}”?`} description="Ela sai da sua lista. Não dá para desfazer."
        footer={<>
          <PressButton size="lg" variant="outline" className="px-5" onClick={() => setQual(null)}>Manter</PressButton>
          <PressButton size="lg" className="px-5" fase={fase} indo="Apagando…" onClick={async () => { if (await enviar(() => apagarMinhaMeta(qual!.id), "Meta apagada")) setQual(null); }}>Apagar</PressButton>
        </>}>
        {erro && <p className="cf-erro" role="alert">{erro}</p>}
      </SettleModal>
    </section>
  );
}
