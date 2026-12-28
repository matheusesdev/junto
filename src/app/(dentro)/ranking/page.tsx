import { Crown } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Aposta } from "@/componentes/Aposta";
import { AnimatedNumber } from "@/componentes/easyui/AnimatedNumber";
import { Periodos } from "@/componentes/Periodos";
import { Retrospectiva } from "@/componentes/retrospectiva/Retrospectiva";
import { Provocar } from "@/componentes/Provocar";
import { todasAsMarcas } from "@/lib/cartelas";
import { retrospectivas } from "@/lib/anos";
import { CombinarDupla } from "@/componentes/EmDupla";
import { PlacarDaDupla } from "@/componentes/PlacarDaDupla";
import { rendimentos, retiradas } from "@/lib/dinheiro";
import { duplas } from "@/lib/dupla";
import { andamentoDaDupla, faltaDoMes, mesesAbertos, sugerirMeta } from "@/lib/duplas";
import { movimentos } from "@/lib/pote";
import { anosComRetrospectiva } from "@/lib/retrospectiva";
import { apostas, dadosProvocar } from "@/lib/jogo";
import { calcularPlacar, campeoes, hojeAqui, mostrarPorcento, nomeDoMes, reais, type ChaveDisputa } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Ranking" };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const DISPUTAS: Record<ChaveDisputa, { nome: string; mostrar: (n: number) => string }> = {
  total: { nome: "Quem guardou mais da própria meta", mostrar: mostrarPorcento },
  dias: { nome: "Guardou em mais dias", mostrar: (n) => plural(n, "dia", "dias") },
  semanas: { nome: "Mais semanas seguidas", mostrar: (n) => plural(n, "semana", "semanas") },
  maiorDia: { nome: "Maior parte da meta num só dia", mostrar: mostrarPorcento },
};

export default async function Pagina({ searchParams }: { searchParams: Promise<{ periodo?: string | string[] }> }) {
  const { eu, par, pessoas } = await casal();
  const mesAtual = hojeAqui().slice(0, 7);
  const { periodo } = await searchParams;
  const geral = periodo === "geral";
  const mes = typeof periodo === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo) ? periodo : mesAtual;

  const [marcas, premios, provocar, saidas, rendeu, emDupla] = await Promise.all([todasAsMarcas(eu.casal), apostas(eu.casal), dadosProvocar(eu, par), retiradas(eu.casal), rendimentos(eu.casal), duplas(eu.casal)]);
  const hoje = hojeAqui();
  const anos = await retrospectivas(eu.casal, anosComRetrospectiva(marcas, hoje), hoje, marcas, movimentos(saidas, rendeu), par !== null);
  const ids: [number, number] = [1, 2];
  const placar = calcularPlacar(geral ? marcas : marcas.filter((m) => m.dia.startsWith(mes)), ids);
  const passados = [
    ...campeoes(marcas, ids, mesAtual, emDupla).map((c) => ({ mes: c.mes, lider: c.lider, fim: `${Math.max(...c.pontos)} a ${Math.min(...c.pontos)}`, dupla: false })),
    ...[...emDupla.values()].filter((d) => d.mes < mesAtual).map((d) => ({ mes: d.mes, lider: null, fim: andamentoDaDupla(marcas, d).bateu ? "meta batida" : "não deu", dupla: true })),
  ].sort((a, b) => (a.mes < b.mes ? 1 : -1));
  const nas: typeof DISPUTAS = placar.porMes ? { ...DISPUTAS, semanas: { nome: "Mais meses seguidos", mostrar: (n) => plural(n, "mês", "meses") } } : DISPUTAS;
  const dupla = geral ? undefined : emDupla.get(mes);
  const nome = (id: number) => pessoas[id - 1]?.nome ?? "Seu par";
  const encerrado = !geral && mes < mesAtual;
  const vazio = placar.disputas[0].valores.every((v) => v === 0);

  const aposta = geral ? undefined : premios.get(mes);
  const manchete = vazio
    ? "Ninguém marcou ainda. O primeiro ponto está livre."
    : placar.lider === null
      ? encerrado ? "Terminou empatado" : "Tudo empatado"
      : `${nome(placar.lider)} ${encerrado ? "venceu o mês" : "está na frente"}`;

  const abas = [
    { id: "", label: "Este mês" },
    { id: "geral", label: "Geral" },
    ...(encerrado ? [{ id: mes, label: nomeDoMes(mes) }] : []),
  ];

  return (
    <>
      <Periodos abas={abas} atual={geral ? "geral" : encerrado ? mes : ""} />

      {dupla ? (
        <>
          <PlacarDaDupla nome={nomeDoMes(mes).split(" ")[0]} meta={dupla.meta} dados={andamentoDaDupla(marcas, dupla)} nomes={[nome(1), nome(2)]} resta={faltaDoMes(hoje)} encerrado={encerrado} />
          <p className="ct-aviso">{encerrado ? "Neste mês não houve disputa." : "Este mês não tem disputa nem aposta. O que cada um guarda continua contando no placar geral."}</p>
        </>
      ) : (
      <>
      <section data-passo="ranking" className="ct-cartao is-claro cf-arena">
        <h2 className="ct-h2">{geral ? "Desde o começo" : nomeDoMes(mes)}</h2>
        <div className="cf-pontos">
          {ids.map((id, i) => (
            <div key={id} className={`p${id}`}>
              <span className="cf-coroa">{placar.lider === id && <Crown aria-hidden />}</span>
              <b><AnimatedNumber value={placar.pontos[i]} /></b>
              {nome(id)}
            </div>
          ))}
        </div>
        <p className="text-center text-lg font-semibold">{manchete}</p>
        {encerrado && aposta && <p className="mt-2 text-center">{placar.lider ? `${nome(3 - placar.lider)} ${aposta.premio}.` : `A aposta era: quem perder ${aposta.premio}.`}</p>}
        {!encerrado && provocar && <div className="mt-5 text-center"><Provocar {...provocar} /></div>}
      </section>
      {!geral && !encerrado && par && <Aposta premio={aposta?.premio ?? null} quem={aposta ? nome(aposta.lado) : null} />}

      <section className="ct-cartao cf-larga">
        <h2 className="ct-h2">As quatro disputas</h2>
        <ul className="cf-disputas cf-confronto">
          <li className="cf-so-site cf-confronto-topo" aria-hidden><span>Disputa</span><span>{nome(1)}</span><span>{nome(2)}</span><span>Ponto</span></li>
          {placar.disputas.map((d) => (
            <li key={d.chave}>
              <h3>{nas[d.chave].nome}</h3>
              {ids.map((id, i) => {
                const maior = Math.max(...d.valores);
                return (
                  <div key={id} className={`cf-linha p${id}${d.vencedor === id ? " venceu" : ""}`}>
                    <span>{nome(id)}</span>
                    <span className="cf-barra" aria-hidden><i style={{ width: `${maior ? (d.valores[i] / maior) * 100 : 0}%` }} /></span>
                    <span className="ct-num">{nas[d.chave].mostrar(d.valores[i])}{d.quantias && <small>{reais(d.quantias[i])}</small>}</span>
                    <span className="ct-num ct-sobe">{d.vencedor === id && <i><span className="cf-so-site">{nome(id)} </span>+1</i>}</span>
                  </div>
                );
              })}
              {d.vencedor === null && <span className="cf-so-site cf-empate">Empate</span>}
            </li>
          ))}
        </ul>
        <p className="ct-nota">Cada disputa vale 1 ponto. Empate não pontua. Com pontos iguais, fica na frente quem foi mais longe na própria parte.</p>
        {placar.porMes && <p className="ct-nota">Como alguém aqui guarda por mês, contam os meses seguidos em vez das semanas, desde que os dois começaram.</p>}
        <p className="ct-nota">Nas de dinheiro, vale quanto cada um andou na própria parte da meta do casal, e não os reais. Quem guarda R$ 100 de uma parte de R$ 1.000 empata com quem guarda R$ 500 de uma de R$ 5.000. Enquanto não há meta do casal, vale o tamanho da cartela.</p>
      </section>
      </>
      )}
      {!geral && !encerrado && par && (
        <CombinarDupla par={par.nome} sugestao={sugerirMeta(marcas, mesAtual)}
          meses={mesesAbertos(hoje).map((m) => ({ mes: m, nome: nomeDoMes(m).toLowerCase().split(" ")[0], combinado: emDupla.has(m) ? { meta: emDupla.get(m)!.meta, quem: nome(emDupla.get(m)!.lado) } : null }))} />
      )}
      {!par && <p className="ct-aviso">Seu par ainda não tem conta, então por enquanto você joga sem adversário.</p>}

      {passados.length > 0 && (
        <section className="ct-cartao is-claro">
          <h2 className="ct-h2">Como terminou cada mês</h2>
          <ul className="cf-campeoes">
            {passados.map((c) => (
              <li key={c.mes}>
                <Link className="cf-link" href={`/ranking?periodo=${c.mes}`}>{nomeDoMes(c.mes)}</Link>
                <span><b className={c.lider ? `cf-quem p${c.lider}` : undefined}>{c.dupla ? "Em dupla" : c.lider ? nome(c.lider) : "Empate"}</b>, <span className={c.dupla ? undefined : "ct-num"}>{c.fim}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Retrospectiva anos={anos} nomes={[nome(1), nome(2)]} temPar={par !== null} />
    </>
  );
}
