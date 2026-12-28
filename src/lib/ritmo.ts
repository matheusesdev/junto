import type { Objetivo } from "./jogo";
import { deQuemE, emReais } from "./partes";
import { paraObjetivo, type Movimento } from "./pote";
import { nomeDoMes, reais, semanaDe, type Marca } from "./regras";

/** De quanto em quanto tempo a pessoa separa o dinheiro. Cada um escolhe o seu. */
export type Ritmo = "semana" | "mes";
export const ritmoValido = (r: unknown): r is Ritmo => r === "semana" || r === "mes";
/** Uma escolha: o lado de quem fez e o mês em que passa a valer no ranking. */
export type Escolha = { lado: number; desde: string; ritmo: Ritmo };
export const POR: Record<Ritmo, string> = { semana: "por semana", mes: "por mês" };

const DIA = 86_400_000;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);
const emBolinhas = (v: number) => Math.ceil(v / 5 - 1e-9) * 5;
/** Os meses em fila, para contar a distância entre dois. */
const numeroDoMes = (mes: string) => Number(mes.slice(0, 4)) * 12 + Number(mes.slice(5, 7)) - 1;
export const mesSeguinte = (mes: string) => new Date(Date.UTC(Number(mes.slice(0, 4)), Number(mes.slice(5, 7)), 1)).toISOString().slice(0, 7);
const segundaDe = (dia: string) => new Date((semanaDe(dia) * 7 + 4) * DIA).toISOString().slice(0, 10);
const soONome = (mes: string) => nomeDoMes(mes).split(" ")[0];

/** O que cada um usa agora. Quem ainda está só vê a conta do par no próprio ritmo. */
export function ritmosDeAgora(escolhas: Escolha[], lados: number[] = [1, 2]): [Ritmo, Ritmo] {
  const de = (lado: number) => escolhas.filter((e) => e.lado === lado).sort((a, b) => (a.desde < b.desde ? 1 : -1))[0]?.ritmo ?? "semana";
  return [de(lados.includes(1) ? 1 : 2), de(lados.includes(2) ? 2 : 1)];
}

/**
 * Nos meses em que alguém guarda por mês, semanas seguidas não servem de disputa: cada marca leva quantos meses seguidos a pessoa já tinha guardado.
 * A contagem começa quando os dois já estavam guardando, para quem chegou depois não sair perdendo.
 */
export function comRitmo<M extends Pick<Marca, "lado" | "dia">>(marcas: M[], escolhas: Escolha[]): (M & { meses?: number })[] {
  if (!escolhas.some((e) => e.ritmo === "mes")) return marcas;
  const guardou = [1, 2].map((lado) => new Set(marcas.filter((m) => m.lado === lado).map((m) => numeroDoMes(m.dia))));
  const comeco = Math.max(...guardou.filter((g) => g.size).map((g) => Math.min(...g)));
  const porMes = (mes: string) => [1, 2].some((lado) => escolhas.filter((e) => e.lado === lado && e.desde <= mes).sort((a, b) => (a.desde < b.desde ? 1 : -1))[0]?.ritmo === "mes");
  return marcas.map((m) => {
    if (!porMes(m.dia.slice(0, 7))) return m;
    const deste = numeroDoMes(m.dia);
    let meses = 1;
    while (deste - meses >= comeco && guardou[m.lado - 1].has(deste - meses)) meses++;
    return { ...m, meses };
  });
}

export type Plano = {
  ritmo: Ritmo;
  /** "Dezembro" ou "Esta semana". */
  periodo: string;
  /** Quanto cabe à pessoa no período. Não muda enquanto ela guarda. Zero com a parte completa. */
  alvo: number;
  guardou: number;
  resta: number;
  /** Quanto fica para o período seguinte, se este for cumprido. Null no último. */
  proximo: { nome: string; valor: number } | null;
  /** A meta foi escolhida com o mês no fim: a conta começa no mês seguinte. */
  depois: string | null;
};

type Alvo = Pick<Objetivo, "valor" | "base" | "parte1" | "prazo">;
type Marcas = Parameters<typeof deQuemE>[0];

/** Quanto a pessoa separa neste mês ou nesta semana para a parte dela ficar pronta na data. Null sem data, com a data vencida ou com a meta alcançada. */
export function planoDe(o: Alvo, marcas: Marcas, movimentos: Movimento[], lado: number, ritmo: Ritmo, hoje: string): Plano | null {
  if (!o.prazo || hoje > o.prazo.ate) return null;
  const { ate, desde } = o.prazo;
  const guardado = paraObjetivo(marcas.reduce((a, m) => a + m.valor, 0), o.base, movimentos);
  const faltaDosDois = o.valor - guardado;
  if (faltaDosDois <= 0) return null;
  const partes = deQuemE(marcas, movimentos, guardado).partes;
  const faltas = emReais(o.valor, o.parte1).map((cabe, i) => Math.max(0, cabe - partes[i]));
  // O que rendeu, ou o que o outro guardou além da parte dele, alivia os dois na mesma proporção.
  const falta = Math.round(faltas[lado - 1] * Math.min(1, faltaDosDois / (faltas[0] + faltas[1])));
  const mes = hoje.slice(0, 7);
  const segunda = segundaDe(hoje);
  const inicio = ritmo === "mes" ? `${mes}-01` : desde > segunda ? desde : segunda;
  const guardou = Math.min(partes[lado - 1], marcas.reduce((a, m) => a + (m.lado === lado && m.dia >= inicio ? m.valor : 0), 0));
  const periodo = ritmo === "mes" ? soONome(mes) : "Esta semana";
  if (!falta) return { ritmo, periodo, alvo: 0, guardou, resta: 0, proximo: null, depois: null };

  let faltam: number;
  if (ritmo === "mes") {
    // O mês da data só entra na conta se ela cair do dia 10 em diante: antes disso, o salário dele pode não ter chegado.
    faltam = Math.max(1, numeroDoMes(ate) - numeroDoMes(mes) + (Number(ate.slice(8)) >= 10 ? 1 : 0));
    if (faltam > 1 && desde.startsWith(mes) && Number(desde.slice(8)) > 15)
      return { ritmo, periodo, alvo: Math.min(falta, emBolinhas(falta / (faltam - 1))), guardou, resta: 0, proximo: null, depois: soONome(mesSeguinte(mes)).toLowerCase() };
  } else faltam = Math.max(1, (dias(inicio, ate) + 1) / 7);

  // Conta a partir do que faltava no começo do período: guardar não muda o alvo dele, só o que resta.
  const noComeco = falta + guardou;
  const alvo = Math.min(noComeco, emBolinhas(noComeco / faltam));
  const resta = Math.min(falta, Math.max(0, alvo - guardou));
  const sobra = falta - resta;
  return {
    ritmo, periodo, alvo, guardou, resta, depois: null,
    proximo: sobra > 0 ? { nome: ritmo === "mes" ? soONome(mesSeguinte(mes)).toLowerCase() : "semana que vem", valor: Math.min(sobra, emBolinhas(sobra / Math.max(1, faltam - 1))) } : null,
  };
}

/** "guardem R$ 1.670 por mês" ou, com ritmos diferentes, quanto guarda cada um. */
export function quantoGuardar(planos: [Plano | null, Plano | null], nomes: [string, string]): string | undefined {
  const [a, b] = planos;
  if (!a || !b) return undefined;
  if (a.ritmo === b.ritmo) return `guardem ${reais(a.alvo + b.alvo)} ${POR[a.ritmo]}`;
  const partes = [a, b].flatMap((p, i) => (p.alvo ? [`${nomes[i]} guarda ${reais(p.alvo)} ${POR[p.ritmo]}`] : []));
  return partes.join(" e ");
}

/** Para andamentoDoPrazo: basta um dos dois guardar por mês. */
export const folgaDe = (ritmos: Ritmo[]) => (ritmos.includes("mes") ? 31 : 7);

/** O recado do mascote e o do lembrete. Null quando não há o que separar agora. */
export const recadoDoPlano = (p: Plano | null) =>
  !p || !p.resta ? null : p.guardou ? `${p.periodo}: faltam ${reais(p.resta)} da sua parte.` : `${p.periodo}: sua parte é ${reais(p.resta)}.`;
