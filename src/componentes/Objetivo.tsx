"use client";

import { Camera } from "lucide-react";
import { useEffect, useState, type ChangeEvent } from "react";
import { salvarObjetivo } from "@/app/acoes";
import { milhar, reais } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { diminuir } from "./foto";
import { useEnvio } from "./useEnvio";
import { useReais } from "./useReais";

type Dados = { nome: string; valor: number; foto: string | null; guardado: number; prazo: string | null };

function Formulario({ atual, novo, pronto }: { atual: Dados | null; novo: boolean; pronto: () => void }) {
  const [nome, setNome] = useState(novo ? "" : (atual?.nome ?? ""));
  const { valor, texto, campo, digitar } = useReais(novo ? null : (atual?.valor ?? null));
  const [foto, setFoto] = useState<{ blob: Blob; url: string } | "tirar" | null>(null);
  const [prazo, setPrazo] = useState(novo ? "" : (atual?.prazo ?? ""));
  const { enviando, erro, setErro, enviar } = useEnvio();
  const mostrada = foto === "tirar" ? null : foto ? foto.url : !novo && atual?.foto ? `/objetivo/foto?v=${atual.foto}` : null;

  useEffect(() => () => { if (foto && foto !== "tirar") URL.revokeObjectURL(foto.url); }, [foto]);

  async function escolher(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = "";
    if (!arquivo) return;
    setErro(null);
    try {
      const blob = await diminuir(arquivo);
      setFoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setErro("Não consegui abrir essa foto. Tente outra.");
    }
  }

  return (
    <form
      className="cf-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!nome.trim()) return setErro("Dê um nome ao objetivo.");
        if (valor === null || valor < 100) return setErro(`O valor precisa ser de pelo menos ${reais(100)}.`);
        const dados = new FormData();
        dados.set("nome", nome);
        dados.set("valor", String(valor));
        dados.set("prazo", prazo);
        if (novo) dados.set("novo", "sim");
        if (foto) dados.set("foto", foto === "tirar" ? "tirar" : foto.blob);
        if (await enviar(() => salvarObjetivo(dados))) pronto();
      }}
    >
      <div className="ct-campo">
        <label htmlFor="obj-nome">Para que vocês estão guardando?</label>
        <div className="cf-entrada">
          <input id="obj-nome" value={nome} maxLength={40} autoComplete="off" autoCapitalize="sentences" placeholder="Viagem para a praia" onChange={(e) => setNome(e.target.value)} />
        </div>
      </div>
      <div className="ct-campo">
        <label htmlFor="obj-valor">Quanto custa</label>
        <div className="cf-entrada">
          <span aria-hidden>R$</span>
          <input ref={campo} id="obj-valor" inputMode="numeric" autoComplete="off" placeholder={milhar(8000)} value={texto} onChange={digitar} />
        </div>
      </div>
      <div className="ct-campo">
        <label htmlFor="obj-prazo">Até quando (se quiserem)</label>
        <div className="cf-entrada">
          <input id="obj-prazo" type="date" value={prazo} onChange={(e) => { setErro(null); setPrazo(e.target.value); }} />
        </div>
        {prazo ? <button type="button" className="cf-link" onClick={() => setPrazo("")}>Tirar a data</button> : <p className="cf-dica">Com uma data, a conta de quanto guardar por semana aparece sozinha.</p>}
      </div>
      <div className="cf-foto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {mostrada && <img src={mostrada} alt="Foto escolhida" />}
        <label className="cf-foto-escolher">
          <Camera aria-hidden /> {mostrada ? "Trocar a foto" : "Colocar uma foto"}
          <input type="file" accept="image/*" className="ct-oculto" onChange={escolher} />
        </label>
        {mostrada && <button type="button" className="cf-link" onClick={() => setFoto("tirar")}>Tirar</button>}
      </div>
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton type="submit" size="lg" fullWidth disabled={enviando}>{enviando ? "Salvando…" : "Salvar objetivo"}</PressButton>
    </form>
  );
}

type Plano = { frase: string; cada: string | null; ritmo: string | null; tipo: string };

/** O que os dois querem conquistar com o dinheiro somado. */
export function Objetivo({ dados, previsao, plano }: { dados: Dados | null; previsao: string | null; plano: Plano | null }) {
  const [janela, setJanela] = useState<"editar" | "novo" | null>(null);
  const parte = dados ? Math.min(1, dados.guardado / dados.valor) : 0;
  const chegou = dados !== null && dados.guardado >= dados.valor;
  return (
    <section className="ct-cartao is-claro cf-objetivo" id="objetivo">
      {dados ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {dados.foto && <img className="cf-objetivo-foto" src={`/objetivo/foto?v=${dados.foto}`} alt="" />}
          <h2 className="ct-h2">{dados.nome}</h2>
          <p className="cf-andamento ct-num">
            <span><b className="ct-acento">{reais(Math.min(dados.guardado, dados.valor))}</b> de {reais(dados.valor)}</span>
            <span>{Math.floor(parte * 100)}%</span>
          </p>
          <span className="cf-barra" aria-hidden><i style={{ width: `${parte * 100}%` }} /></span>
          <p>{chegou ? <b>Vocês conseguiram! Já dá para realizar.</b> : <>Faltam {reais(dados.valor - dados.guardado)}. {previsao}</>}</p>
          {plano && <p className={`cf-plano is-${plano.tipo}`}>{plano.frase} {plano.cada} {plano.ritmo && <b>{plano.ritmo}</b>}</p>}
          {chegou && <PressButton size="lg" onClick={() => setJanela("novo")}>Escolher o próximo objetivo</PressButton>}
          <button type="button" className="cf-link" onClick={() => setJanela("editar")}>Mudar nome, valor, data ou foto</button>
        </>
      ) : (
        <>
          <h2 className="ct-h2">Para que é esse dinheiro?</h2>
          <p>Uma viagem, um sofá, a entrada da casa. Escolham juntos, coloquem uma foto e vejam a barra encher com o que os dois guardam.</p>
          <PressButton size="lg" onClick={() => setJanela("editar")}>Escolher objetivo</PressButton>
        </>
      )}
      <SettleModal open={janela !== null} onClose={() => setJanela(null)} title={janela === "novo" ? "Próximo objetivo" : "Objetivo de vocês"}
        description={janela === "novo" ? "O que já foi guardado para o anterior sai desta conta. Quando gastarem, anotem a retirada em “O dinheiro de verdade”." : undefined}>
        <Formulario atual={dados} novo={janela === "novo"} pronto={() => setJanela(null)} />
      </SettleModal>
    </section>
  );
}
