import { reais } from "./regras";

export type Retirada = { id: string; usuarioId: number; valor: number; motivo: string; doObjetivo: boolean; dia: string; hora: string };
export type Rendimento = { id: string; usuarioId: number; valor: number; dia: string; hora: string };
/** O que mexe no pote sem ser bolinha. Rendimento é uma saída ao contrário: valor negativo. */
export type Movimento = Pick<Retirada, "valor" | "doObjetivo" | "dia" | "hora">;
export const movimentos = (retiradas: Retirada[], rendimentos: Rendimento[]): Movimento[] =>
  [...retiradas, ...rendimentos.map((r) => ({ valor: -r.valor, doObjetivo: false, dia: r.dia, hora: r.hora }))]
    .sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? -1 : a.dia + a.hora > b.dia + b.hora ? 1 : 0));

export type Conferencia = { usuarioId: number; valor: number; esperado: number; dia: string };

const somar = (l: { valor: number }[]) => l.reduce((a, x) => a + x.valor, 0);

/** O que deve haver no pote agora. Desmarcar depois de retirar não deixa o pote negativo. */
export const saldo = (guardado: number, movimentos: Pick<Movimento, "valor">[]) => Math.max(0, guardado - somar(movimentos));

/** Quanto do guardado vale para o objetivo atual: sem o dos anteriores e sem o que saiu para outra coisa. O que rendeu entra. */
export const paraObjetivo = (guardado: number, base: number, movimentos: Pick<Movimento, "valor" | "doObjetivo">[]) =>
  Math.max(0, guardado - base - somar(movimentos.filter((r) => !r.doObjetivo)));

/** A última conferência como está agora: anotar a saída que faltava, por exemplo, acerta a diferença. */
export function situacao(c: Pick<Conferencia, "valor" | "esperado">, saldoAgora: number) {
  if (comparar({ valor: c.valor, esperado: saldoAgora }).tipo === "bateu") return { tipo: "bateu", frase: "Bate certinho" } as const;
  const r = comparar(c);
  if (r.tipo === "bateu") return { tipo: "bateu", frase: "Bateu certinho" } as const;
  return { tipo: r.tipo, frase: r.tipo === "falta" ? `Faltavam ${reais(r.quanto)}` : `Tinha ${reais(r.quanto)} a mais` } as const;
}

/** Compara o contado com o esperado. Um real de diferença é só arredondamento dos centavos. */
export function comparar({ valor, esperado }: Pick<Conferencia, "valor" | "esperado">) {
  const diferenca = valor - esperado;
  if (Math.abs(diferenca) <= 1) return { tipo: "bateu", quanto: 0, frase: "Bateu certinho" } as const;
  const quanto = Math.abs(diferenca);
  return diferenca < 0
    ? ({ tipo: "falta", quanto, frase: `Faltam ${reais(quanto)}` } as const)
    : ({ tipo: "sobra", quanto, frase: `Tem ${reais(quanto)} a mais` } as const);
}
