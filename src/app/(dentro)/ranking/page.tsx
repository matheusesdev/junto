import type { Metadata } from "next";
import Link from "next/link";
import { todasAsMarcas } from "@/lib/cartelas";
import { calcularPlacar, campeoes, reais, type ChaveDisputa } from "@/lib/regras";
import { casal } from "@/lib/sessao";

export const metadata: Metadata = { title: "Ranking" };

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const DISPUTAS: Record<ChaveDisputa, { nome: string; mostrar: (n: number) => string }> = {
  total: { nome: "Guardou mais", mostrar: reais },
  dias: { nome: "Guardou em mais dias", mostrar: (n) => plural(n, "dia", "dias") },
  semanas: { nome: "Mais semanas seguidas", mostrar: (n) => plural(n, "semana", "semanas") },
  maiorDia: { nome: "Maior valor num só dia", mostrar: reais },
};
const nomeDoMes = (mes: string) => {
  const nome = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-01T00:00:00Z`));
  return nome[0].toUpperCase() + nome.slice(1);
};

export default async function Pagina({ searchParams }: { searchParams: Promise<{ periodo?: string | string[] }> }) {
  const { par, pessoas } = await casal();
  const mesAtual = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit" }).format(new Date());
  const { periodo } = await searchParams;
  const geral = periodo === "geral";
  const mes = typeof periodo === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(periodo) ? periodo : mesAtual;

  const marcas = await todasAsMarcas();
  const ids: [number, number] = [1, 2];
  const placar = calcularPlacar(geral ? marcas : marcas.filter((m) => m.dia.startsWith(mes)), ids);
  const passados = campeoes(marcas, ids, mesAtual);
  const nome = (id: number) => pessoas[id - 1]?.nome ?? "Seu par";
  const encerrado = !geral && mes < mesAtual;
  const vazio = placar.disputas[0].valores.every((v) => v === 0);

  const manchete = vazio
    ? "Ninguém marcou ainda. O primeiro ponto está livre."
    : placar.lider === null
      ? encerrado ? "Terminou empatado" : "Tudo empatado"
      : `${nome(placar.lider)} ${encerrado ? "venceu o mês" : "está na frente"}`;

  return (
    <>
      <h1>Ranking</h1>
      <div className="periodos">
        <Link href="/ranking" aria-current={!geral && mes === mesAtual ? "true" : undefined}>Este mês</Link>
        <Link href="/ranking?periodo=geral" aria-current={geral ? "true" : undefined}>Geral</Link>
      </div>

      <section className="placar">
        <h2>{geral ? "Desde o começo" : nomeDoMes(mes)}</h2>
        <div className="pontos">
          {ids.map((id, i) => (
            <div key={id} className={`p${id}`}>
              <span className="numero">{placar.pontos[i]}</span>
              <span>{nome(id)}</span>
            </div>
          ))}
        </div>
        <p className="manchete">{manchete}</p>
      </section>

      <ul className="disputas">
        {placar.disputas.map((d) => (
          <li key={d.chave}>
            <h3>{DISPUTAS[d.chave].nome}</h3>
            {ids.map((id, i) => {
              const maior = Math.max(...d.valores);
              return (
                <div key={id} className={`linha p${id}${d.vencedor === id ? " venceu" : ""}`}>
                  <span>{nome(id)}</span>
                  <i aria-hidden><i style={{ width: `${maior ? (d.valores[i] / maior) * 100 : 0}%` }} /></i>
                  <span>{DISPUTAS[d.chave].mostrar(d.valores[i])}</span>
                  <span className="ponto">{d.vencedor === id && "+1"}</span>
                </div>
              );
            })}
          </li>
        ))}
      </ul>
      <p className="dica">Cada disputa vale 1 ponto. Empate não pontua. Com pontos iguais, fica na frente quem guardou mais.</p>
      {!par && <p className="recado">Seu par ainda não tem conta, então por enquanto você joga sem adversário.</p>}

      {passados.length > 0 && (
        <>
          <h2>Campeões de cada mês</h2>
          <ul className="campeoes">
            {passados.map((c) => (
              <li key={c.mes}>
                <Link href={`/ranking?periodo=${c.mes}`}>{nomeDoMes(c.mes)}</Link>
                <span className={c.lider ? `p${c.lider}` : undefined}>{c.lider ? nome(c.lider) : "Empate"}, {Math.max(...c.pontos)} a {Math.min(...c.pontos)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
