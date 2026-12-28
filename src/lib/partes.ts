import type { Objetivo } from "./jogo";
import { paraObjetivo, type Movimento } from "./pote";
import { META_MAXIMA, META_MINIMA } from "./regras";

/** Contas da divisão da meta do casal, sem banco: servem ao servidor e à tela. */
export type Proposta = { proposta: number | null; de: number | null };

export const parteValida = (p: number) => Number.isInteger(p) && p >= 10 && p <= 90 && p % 5 === 0;
/** Troca entre "a minha porcentagem" e "a do lado 1". Serve nos dois sentidos. */
export const minhaParte = (p: number, lado: number) => (lado === 1 ? p : 100 - p);
/** Em reais. As duas somadas dão sempre o valor inteiro. */
export function emReais(valor: number, parte1: number): [number, number] {
  const um = Math.round((valor * parte1) / 100);
  return [um, valor - um];
}

/**
 * De quem é o que está guardado para a meta de agora. Valem os reais mais novos, até somar `guardado`:
 * os antigos pagaram metas anteriores ou saíram numa retirada, como no pote. O que rendeu ajuda os dois e vem à parte.
 */
export function deQuemE(marcas: { lado: number; valor: number; dia: string; hora: string }[], movimentos: Movimento[], guardado: number): { partes: [number, number]; rendeu: number } {
  const entrou = [
    ...marcas.map((m) => ({ lado: m.lado, valor: m.valor, em: m.dia + m.hora })),
    ...movimentos.filter((m) => m.valor < 0).map((m) => ({ lado: 3, valor: -m.valor, em: m.dia + m.hora })),
  ].sort((a, b) => (a.em < b.em ? 1 : a.em > b.em ? -1 : 0));
  const soma = [0, 0, 0];
  let resta = guardado;
  for (const { lado, valor } of entrou) {
    if (resta <= 0) break;
    const usa = Math.min(resta, valor);
    soma[lado - 1] += usa;
    resta -= usa;
  }
  return { partes: [soma[0], soma[1]], rendeu: soma[2] };
}

/** Quanto falta para a pessoa completar a parte dela, em reais. */
export function faltaNaParte(o: Pick<Objetivo, "valor" | "base" | "parte1">, marcas: Parameters<typeof deQuemE>[0], movimentos: Movimento[], lado: number): number {
  const guardado = paraObjetivo(marcas.reduce((a, m) => a + m.valor, 0), o.base, movimentos);
  return Math.max(0, emReais(o.valor, o.parte1)[lado - 1] - deQuemE(marcas, movimentos, guardado).partes[lado - 1]);
}

/** O valor da próxima cartela, para cobrir o que falta. Null se a parte já está completa: daí em diante, a pessoa escolhe. */
export function cartelaSugerida(falta: number): number | null {
  return falta <= 0 ? null : Math.min(META_MAXIMA, Math.max(META_MINIMA, Math.ceil(falta / 5) * 5));
}

/** O que o cartão da divisão mostra, do ponto de vista de `lado`. */
export function dadosDaDivisao(o: Pick<Objetivo, "nome" | "valor" | "parte1" | "proposta" | "propostaDe">, marcas: Parameters<typeof deQuemE>[0], movimentos: Movimento[], guardado: number, lado: number, par: string | null) {
  const { partes, rendeu } = deQuemE(marcas, movimentos, guardado);
  return {
    meta: o.nome, valor: o.valor, parte1: o.parte1, lado, par, guardou: partes, rendeu,
    proposta: o.proposta === null ? null : { parte1: o.proposta, minha: o.propostaDe === lado },
  };
}
