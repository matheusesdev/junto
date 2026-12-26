import type { Bolinha } from "./cartelas";

/**
 * As bolinhas em aberto que somam `valor`, ou o mais perto que dá sem passar. Entre as somas iguais, a que usa menos bolinhas.
 * Os valores são múltiplos de 5, então a conta anda de 5 em 5.
 */
export function escolherBolinhas(bolinhas: Bolinha[], valor: number): Bolinha[] {
  const livres = bolinhas.filter((b) => !b.marcada);
  const teto = Math.floor(Math.min(valor, livres.reduce((a, b) => a + b.valor, 0)) / 5);
  if (!(teto > 0)) return [];
  const porValor = new Map<number, Bolinha[]>();
  for (const b of livres) porValor.set(b.valor, [...(porValor.get(b.valor) ?? []), b]);
  // melhor[s]: com quantas bolinhas dá para somar s; usou[v][s]: quantas de v entram nessa soma.
  let melhor = new Array<number>(teto + 1).fill(Infinity);
  melhor[0] = 0;
  const usou: { valor: number; quantas: Uint16Array }[] = [];
  for (const [v, lista] of [...porValor].sort((a, b) => b[0] - a[0])) {
    const passo = v / 5, nova = [...melhor], quantas = new Uint16Array(teto + 1);
    for (let s = passo; s <= teto; s++)
      for (let k = 1; k <= lista.length && k * passo <= s; k++) {
        const n = melhor[s - k * passo] + k;
        if (n < nova[s]) { nova[s] = n; quantas[s] = k; }
      }
    melhor = nova;
    usou.push({ valor: v, quantas });
  }
  let s = teto;
  while (melhor[s] === Infinity) s--;
  const escolhidas: Bolinha[] = [];
  for (const { valor: v, quantas } of usou.reverse()) {
    escolhidas.push(...porValor.get(v)!.slice(0, quantas[s]));
    s -= (quantas[s] * v) / 5;
  }
  return escolhidas.reverse();
}
