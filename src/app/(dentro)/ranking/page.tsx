import { Banknote, Crown, Flag, Flame, Infinity as Infinito, Medal, PiggyBank, Trophy } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Aposta } from "@/componentes/Aposta";
import { AnimatedNumber } from "@/componentes/easyui/AnimatedNumber";
import { Periodos } from "@/componentes/Periodos";
import { Provocar } from "@/componentes/Provocar";
import { melhoresCartelas, todasAsMarcas } from "@/lib/cartelas";
import { apostas, dadosProvocar } from "@/lib/jogo";
import { calcularPlacar, campeoes, conquistasDe, hojeAqui, nomeDoMes, reais, type ChaveDisputa } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Ranking" };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const ICONES: Record<string, typeof Crown> = {
  primeira: PiggyBank, cem: Banknote, dia: Crown, semanas4: Flame, metade: Flag, mil: Medal, semanas12: Infinito, completa: Trophy,
};
const DISPUTAS: Record<ChaveDisputa, { nome: string; mostrar: (n: number) => string }> = {
  total: { nome: "Guardou mais", mostrar: reais },
  dias: { nome: "Guardou em mais dias", mostrar: (n) => plural(n, "dia", "dias") },
  semanas: { nome: "Mais semanas seguidas", mostrar: (n) => plural(n, "semana", "semanas") },
  maiorDia: { nome: "Maior valor num só dia", mostrar: reais },
};

export default async function Pagina({ searchParams }: { searchParams: Promise<{ periodo?: string | string[] }> }) {
  const { eu, par, pessoas } = await casal();
  const mesAtual = hojeAqui().slice(0, 7);
  const { periodo } = await searchParams;
  const geral = periodo === "geral";
  const mes = typeof periodo === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo) ? periodo : mesAtual;

  const [marcas, melhores, premios, provocar] = await Promise.all([todasAsMarcas(), melhoresCartelas(), apostas(), dadosProvocar(eu, par)]);
  const ids: [number, number] = [1, 2];
  const placar = calcularPlacar(geral ? marcas : marcas.filter((m) => m.dia.startsWith(mes)), ids);
  const passados = campeoes(marcas, ids, mesAtual);
  const nome = (id: number) => pessoas[id - 1]?.nome ?? "Seu par";
  const encerrado = !geral && mes < mesAtual;
  const vazio = placar.disputas[0].valores.every((v) => v === 0);

  const aposta = geral ? undefined : premios.get(mes);
  const conquistas = ids.map((id) => conquistasDe(marcas, id, melhores.get(id) ?? 0));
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

      <section className="ct-cartao is-claro">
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
      {!geral && !encerrado && par && <Aposta premio={aposta?.premio ?? null} quem={aposta ? nome(aposta.usuarioId) : null} />}

      <section className="ct-cartao">
        <h2 className="ct-h2">As quatro disputas</h2>
        <ul className="cf-disputas">
          {placar.disputas.map((d) => (
            <li key={d.chave}>
              <h3>{DISPUTAS[d.chave].nome}</h3>
              {ids.map((id, i) => {
                const maior = Math.max(...d.valores);
                return (
                  <div key={id} className={`cf-linha p${id}${d.vencedor === id ? " venceu" : ""}`}>
                    <span>{nome(id)}</span>
                    <span className="cf-barra" aria-hidden><i style={{ width: `${maior ? (d.valores[i] / maior) * 100 : 0}%` }} /></span>
                    <span className="ct-num">{DISPUTAS[d.chave].mostrar(d.valores[i])}</span>
                    <span className="ct-num ct-sobe">{d.vencedor === id && <i>+1</i>}</span>
                  </div>
                );
              })}
            </li>
          ))}
        </ul>
        <p className="ct-nota">Cada disputa vale 1 ponto. Empate não pontua. Com pontos iguais, fica na frente quem guardou mais.</p>
      </section>
      {!par && <p className="ct-aviso">Seu par ainda não tem conta, então por enquanto você joga sem adversário.</p>}

      <section className="ct-cartao is-claro">
        <h2 className="ct-h2">Conquistas</h2>
        <ul className="cf-conquistas">
          {conquistas[0].map((c, i) => {
            const Icone = ICONES[c.chave];
            const donos = ids.filter((_, k) => conquistas[k][i].ganhou);
            return (
              <li key={c.chave} className={donos.length ? undefined : "is-fechada"}>
                <span className="cf-medalha" aria-hidden><Icone /></span>
                <div>
                  <h3>{c.nome}</h3>
                  <p>{c.como}</p>
                </div>
                <p className="cf-donos">{donos.length ? donos.map((id) => <b key={id} className={`cf-quem p${id}`}>{nome(id)}</b>) : "Ninguém ainda"}</p>
              </li>
            );
          })}
        </ul>
      </section>

      {passados.length > 0 && (
        <section className="ct-cartao is-claro">
          <h2 className="ct-h2">Campeões de cada mês</h2>
          <ul className="cf-campeoes">
            {passados.map((c) => (
              <li key={c.mes}>
                <Link className="cf-link" href={`/ranking?periodo=${c.mes}`}>{nomeDoMes(c.mes)}</Link>
                <span><b className={c.lider ? `cf-quem p${c.lider}` : undefined}>{c.lider ? nome(c.lider) : "Empate"}</b>, <span className="ct-num">{Math.max(...c.pontos)} a {Math.min(...c.pontos)}</span></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
