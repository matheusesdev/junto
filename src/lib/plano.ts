import type { Objetivo } from "./jogo";
import { deQuemE, emReais } from "./partes";
import { paraObjetivo, type Movimento } from "./pote";
import { reais, semanaDe } from "./regras";

const DIA = 86_400_000;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);
const emBolinhas = (v: number) => Math.ceil(v / 5 - 1e-9) * 5;
const segundaDe = (dia: string) => new Date((semanaDe(dia) * 7 + 4) * DIA).toISOString().slice(0, 10);

export type Plano = {
  /** Quanto cabe à pessoa nesta semana. Não muda enquanto ela guarda. Zero com a parte completa. */
  alvo: number;
  guardou: number;
  resta: number;
  /** Quanto fica para cada semana seguinte, se esta for cumprida. Null na última. */
  proximo: number | null;
};
/** O dos dois, na ordem dos lados. */
export type Planos = [Plano | null, Plano | null];
type Alvo = Pick<Objetivo, "valor" | "base" | "parte1" | "prazo">;
type Marcas = Parameters<typeof deQuemE>[0];

/** Quanto a pessoa separa nesta semana para a parte dela ficar pronta na data. Null sem data, com a data vencida ou com a meta alcançada. */
export function planoDe(o: Alvo, marcas: Marcas, movimentos: Movimento[], lado: number, hoje: string): Plano | null {
  if (!o.prazo || hoje > o.prazo.ate) return null;
  const { ate, desde } = o.prazo;
  const guardado = paraObjetivo(marcas.reduce((a, m) => a + m.valor, 0), o.base, movimentos);
  const faltaDosDois = o.valor - guardado;
  if (faltaDosDois <= 0) return null;
  const partes = deQuemE(marcas, movimentos, guardado).partes;
  const segunda = segundaDe(hoje);
  const inicio = desde > segunda ? desde : segunda;
  const naSemana = partes.map((p, i) => Math.min(p, marcas.reduce((a, m) => a + (m.lado === i + 1 && m.dia >= inicio ? m.valor : 0), 0)));
  const guardou = naSemana[lado - 1];
  const cabe = emReais(o.valor, o.parte1);
  const faltas = cabe.map((c, i) => Math.max(0, c - partes[i]));
  if (!faltas[lado - 1]) return { alvo: 0, guardou, resta: 0, proximo: null };

  // Conta a partir do que faltava no começo da semana: guardar não muda o alvo dela nem o das próximas, só o que resta.
  // O que rendeu, ou o que alguém guardou além da própria parte, alivia os dois na mesma proporção.
  const antes = cabe.map((c, i) => Math.max(0, c - partes[i] + naSemana[i]));
  const faltavam = antes[0] + antes[1];
  const noComeco = Math.round(antes[lado - 1] * Math.min(1, (faltaDosDois + faltavam - faltas[0] - faltas[1]) / faltavam));
  const falta = Math.min(faltaDosDois, Math.max(0, noComeco - guardou));
  const semanas = Math.max(1, (dias(inicio, ate) + 1) / 7);
  const alvo = Math.min(noComeco, emBolinhas(noComeco / semanas));
  const resta = Math.min(falta, Math.max(0, alvo - guardou));
  const sobra = falta - resta;
  return { alvo, guardou, resta, proximo: sobra > 0 ? Math.min(sobra, emBolinhas(sobra / Math.max(1, semanas - 1))) : null };
}

export const planosDe = (o: Alvo | null, marcas: Marcas, movimentos: Movimento[], hoje: string): Planos =>
  o ? [planoDe(o, marcas, movimentos, 1, hoje), planoDe(o, marcas, movimentos, 2, hoje)] : [null, null];

/** A soma dos dois, para as frases da meta baterem com o cartão de cada um. */
export const juntosNaSemana = ([a, b]: Planos): number | undefined => (a && b ? a.alvo + b.alvo : undefined);

/** O recado do mascote e o do lembrete. Null quando não há o que separar agora. */
export const recadoDoPlano = (p: Plano | null) =>
  !p || !p.resta ? null : p.guardou ? `Faltam ${reais(p.resta)} da sua parte desta semana.` : `Sua parte desta semana é ${reais(p.resta)}.`;
