import { reais } from "./regras";

export type Retirada = { id: string; usuarioId: number; valor: number; motivo: string; doObjetivo: boolean; dia: string; hora: string };
export type Conferencia = { usuarioId: number; valor: number; esperado: number; dia: string };

const somar = (l: { valor: number }[]) => l.reduce((a, x) => a + x.valor, 0);

/** O que deve haver no pote agora. Desmarcar depois de retirar não deixa o pote negativo. */
export const saldo = (guardado: number, retiradas: Pick<Retirada, "valor">[]) => Math.max(0, guardado - somar(retiradas));

/** Quanto do guardado vale para o objetivo atual: sem o dos anteriores e sem o que saiu para outra coisa. */
export const paraObjetivo = (guardado: number, base: number, retiradas: Pick<Retirada, "valor" | "doObjetivo">[]) =>
  Math.max(0, guardado - base - somar(retiradas.filter((r) => !r.doObjetivo)));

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
