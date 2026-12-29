/** O treino da página de apresentação: a pessoa guarda alguns ovinhos e um par de mentira responde. Só contas; nada disto é salvo. */
import type { NoPote } from "@/componentes/pote/cena";

/** O que já está no pote quando a página abre: o mesmo tanto de cada um, para a disputa começar empatada. */
const COMECO = [100, 100, 50, 50, 20, 20, 20, 10, 10, 10, 5, 5];
/** Os ovinhos de quem visita. */
export const OVINHOS = [20, 50, 10, 5, 100, 20, 10, 50];
/** O que o par guarda depois de cada um. Uma resposta a menos que os ovinhos: a última palavra é de quem visita. */
export const RESPOSTAS = [50, 20, 20, 10, 50, 20, 5];

const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

export type Treino = { meus: number[]; respondidas: number };
export const NOVO: Treino = { meus: [], respondidas: 0 };

export const partes = (t: Treino): [number, number] => [soma(COMECO) + soma(t.meus.map((i) => OVINHOS[i])), soma(COMECO) + soma(RESPOSTAS.slice(0, t.respondidas))];
export const acabou = (t: Treino) => t.meus.length === OVINHOS.length && t.respondidas === RESPOSTAS.length;
/** Quantas respostas o par ainda deve. */
export const devendo = (t: Treino) => Math.min(t.meus.length, RESPOSTAS.length) - t.respondidas;

/** As bolinhas do pote. Os códigos são números, como os do pote de verdade: a cena usa o número para girar cada uma. */
export function noPote(t: Treino): NoPote[] {
  return [
    ...COMECO.flatMap((valor, i) => [{ id: String(i * 2 + 1), valor, dono: 1 }, { id: String(i * 2 + 2), valor, dono: 2 }]),
    ...t.meus.map((i) => ({ id: String(100 + i), valor: OVINHOS[i], dono: 1 })),
    ...RESPOSTAS.slice(0, t.respondidas).map((valor, i) => ({ id: String(200 + i), valor, dono: 2 })),
  ];
}
