/** Peças que só existem no computador. No celular, o CSS as esconde (ver `cf-so-site` em site.css). */
import { Crown } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { mesAMes, Linha } from "@/lib/registros";
import { nomeDoMes, reais } from "@/lib/regras";
import { Palavra } from "./Marca";

type Nomes = [string, string];
const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
export const diaCurto = (dia: string) => `${Number(dia.slice(8))} ${MESES[Number(dia.slice(5, 7)) - 1]}`;

/** A meta do casal em destaque, ao lado do pote. */
export function Abertura({ nomes, meta }: { nomes: string | null; meta: { nome: string; valor: number; guardado: number; frase: string | null; prazo: string | null } | null }) {
  if (!meta)
    return (
      <div className="cf-abertura cf-so-site">
        <p className="cf-abertura-de">{nomes ? `O pote de ${nomes}` : "O pote de vocês"}</p>
        <p className="cf-abertura-nome">Cada bolinha conta</p>
        <p className="cf-abertura-frase">Guardem juntos e vejam quem chega mais longe. <Link href="/nos-dois#objetivo">Escolher a meta do casal</Link></p>
      </div>
    );
  const parte = Math.min(1, meta.guardado / meta.valor);
  return (
    <div className="cf-abertura cf-so-site">
      <p className="cf-abertura-de">{nomes ? `A meta de ${nomes}` : "A meta de vocês"}</p>
      <p className="cf-abertura-nome">{meta.nome}</p>
      <p className="cf-abertura-frase">{parte === 1 ? <b>Vocês conseguiram! Já dá para realizar.</b> : <>Faltam <b>{reais(meta.valor - meta.guardado)}</b>. {meta.frase} {meta.prazo}</>}</p>
      <Link href="/nos-dois#objetivo" className="cf-marcos" aria-label={`${Math.floor(parte * 100)}% da meta. Abrir a meta do casal`}>
        <span className="cf-barra" aria-hidden><i style={{ width: `${parte * 100}%` }} /></span>
        <span className="cf-marcos-pe" aria-hidden><b>{reais(Math.min(meta.guardado, meta.valor))}, {Math.floor(parte * 100)}%</b>{reais(meta.valor)}</span>
      </Link>
    </div>
  );
}

export function PlacarDoMes({ mes, pontos, lider, nomes, aposta, children }: { mes: string; pontos: [number, number]; lider: number | null; nomes: Nomes; aposta: string | null; children?: ReactNode }) {
  return (
    <section className="cf-so-site cf-bloco">
      <div className="cf-bloco-topo"><h2 className="ct-h2">Disputa de {nomeDoMes(mes).split(" ")[0].toLowerCase()}</h2><Link href="/ranking" className="cf-link">Ver ranking</Link></div>
      <div className="cf-duelo-curto">
        {[1, 2].map((l) => <div key={l} className={`p${l}`}><b>{pontos[l - 1]}</b><span>{lider === l && <Crown aria-label="Na frente:" />}{nomes[l - 1]}</span></div>)}
      </div>
      <p>{aposta ? <><b>Aposta:</b> quem perder {aposta}.</> : <Link href="/ranking" className="cf-link">Fazer a aposta do mês</Link>}</p>
      {children}
    </section>
  );
}

const Quem = ({ lado, nomes }: { lado: number; nomes: Nomes }) => <span className={`cf-ponto p${lado}`}>{nomes[lado - 1]}</span>;
const valor = (l: Linha) => `${l.tipo === "retirou" ? "−" : "+"}${reais(l.valor)}`;
const oQue = (l: Linha) => (l.tipo === "guardou" ? "Guardou" : l.tipo === "rendeu" ? "O dinheiro rendeu" : `Retirou: ${l.motivo}`);

export function UltimosRegistros({ linhas, nomes }: { linhas: Linha[]; nomes: Nomes }) {
  if (!linhas.length) return null;
  return (
    <section className="cf-so-site cf-bloco">
      <div className="cf-bloco-topo"><h2 className="ct-h2">Últimos registros</h2><Link href="/nos-dois#registros" className="cf-link">Ver todos</Link></div>
      <table className="cf-tabela">
        <thead className="ct-oculto"><tr><th>Quem</th><th>Quando</th><th>Valor</th></tr></thead>
        <tbody>{linhas.map((l) => <tr key={l.id} title={oQue(l)}><td><Quem lado={l.lado} nomes={nomes} /></td><td className="ct-apagado">{diaCurto(l.dia)}</td><td className="ct-num">{valor(l)}</td></tr>)}</tbody>
      </table>
    </section>
  );
}

export function TabelaDeRegistros({ linhas, nomes }: { linhas: Linha[]; nomes: Nomes }) {
  if (!linhas.length) return <p>Nada por aqui neste período.</p>;
  return (
    <table className="cf-tabela">
      <thead><tr><th>Quando</th><th>Quem</th><th>O que</th><th>Valor</th></tr></thead>
      <tbody>{linhas.map((l) => <tr key={l.id}><td className="ct-apagado">{diaCurto(l.dia)}, {l.hora}</td><td><Quem lado={l.lado} nomes={nomes} /></td><td>{oQue(l)}</td><td className="ct-num">{valor(l)}</td></tr>)}</tbody>
    </table>
  );
}

/** Duas barras por mês, uma de cada pessoa, com o valor em cima. */
export function MesAMes({ meses, nomes, sozinho }: { meses: ReturnType<typeof mesAMes>; nomes: Nomes; sozinho: number | null }) {
  const lados = sozinho ? [sozinho] : [1, 2];
  const maior = Math.max(0, ...meses.flatMap((m) => m.valores));
  if (!maior) return null;
  return (
    <section className="cf-so-site cf-bloco">
      <div className="cf-bloco-topo"><h2 className="ct-h2">Mês a mês</h2>{!sozinho && <p className="cf-legenda">{lados.map((l) => <Quem key={l} lado={l} nomes={nomes} />)}</p>}</div>
      <p className="ct-apagado">Quanto cada um guardou, em reais.</p>
      <ol className="cf-meses">
        {meses.map((m) => (
          <li key={m.mes} title={lados.map((l) => `${nomes[l - 1]}: ${reais(m.valores[l - 1])}`).join("\n")}>
            <Link href={`/nos-dois?mes=${m.mes}#registros`} aria-label={`Ver os registros de ${nomeDoMes(m.mes)}. ${lados.map((l) => `${nomes[l - 1]}, ${reais(m.valores[l - 1])}`).join("; ")}`}>
            <span className="cf-meses-barras" aria-hidden>{lados.map((l) => <i key={l} className={`p${l}`} style={{ "--alto": m.valores[l - 1] / maior } as CSSProperties}><span>{m.valores[l - 1].toLocaleString("pt-BR")}</span></i>)}</span>
            <span className="cf-meses-nome" aria-hidden>{nomeDoMes(m.mes).split(" ")[0]}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Rodape() {
  return (
    <footer className="cf-rodape cf-so-site">
      <Palavra muda />
      <Link href="/termos">Termos de uso</Link>
      <Link href="/privacidade">Política de privacidade</Link>
      <Link href="/problema">Contar um problema</Link>
    </footer>
  );
}
