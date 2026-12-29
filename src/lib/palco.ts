/** O roteiro do palco da apresentação: onde cada aparelho está em cada cena. Só contas; quem desenha é componentes/conheca/palco.ts. */

/** x, y, z, e os giros em x, y, z. A câmera fica em z = 8 e vê 4 de altura no plano zero. */
export type Pose = [number, number, number, number, number, number];
export type Aparelho = "cel" | "note" | "tab" | "taca";
export const TELAS = ["inicio", "cartela", "cartela2", "pote", "provocar", "rank"] as const;
type Tela = (typeof TELAS)[number];

/** Uma parada por cena; a primeira (-1) é a entrada, antes de o palco encher a janela. */
export const CENAS = 7;
const VOLTA = Math.PI * 2;
const DEITADO: Record<Aparelho, Pose[]> = {
  cel: [
    [2.6, -2.6, -1, 0.3, Math.PI + 0.5, 0.35],
    [1.35, 0, 0.7, -0.1, -0.5, 0.13],
    [-1.12, 0.06, 2.9, -0.2, 0.42, -0.15],
    [1.0, -0.12, 2.9, 0.14, -0.4, 0.1],
    [-1.05, -0.1, 2.5, -0.12, 0.5, -0.12],
    [1.02, -0.06, 1.3, 0, -0.24 - VOLTA, 0.05],
    [-6.2, -0.3, -1.6, 0, 0.9 - VOLTA, -0.1],
    [-2.0, -0.62, 0.35, -0.04, 0.34 - VOLTA, 0],
  ],
  note: [
    [0, -5, -2, 0.5, 0.9, 0], [0, -5, -2, 0.5, 0.9, 0], [0, -5, -2, 0.5, 0.9, 0], [0, -5, -2, 0.5, 0.9, 0], [0, -5, -2, 0.5, 0.9, 0],
    [0.6, -4.2, -1, 0.7, 1.1, 0], [0.92, -1.08, 0.2, 0.24, -0.42, 0], [0, -1.62, -0.9, 0.16, 0, 0],
  ],
  tab: [
    [6, 0, -2, 0, -1.2, 0], [6, 0, -2, 0, -1.2, 0], [6, 0, -2, 0, -1.2, 0], [6, 0, -2, 0, -1.2, 0], [6, 0, -2, 0, -1.2, 0], [6, 0, -2, 0, -1.2, 0],
    [5, -0.2, -1, 0, -1.4, 0], [2.15, -0.68, 0.2, -0.04, -0.42, 0],
  ],
  // A taça sobe por trás do celular na cena do vencedor e desce quando ela acaba
  taca: [
    [2.1, -6, -1.4, 0, -4, 0], [2.1, -6, -1.4, 0, -4, 0], [2.1, -6, -1.4, 0, -4, 0], [2.1, -6, -1.4, 0, -4, 0], [2.1, -5.4, -1.4, 0.3, -4, 0],
    [2.26, 0.06, -1.4, 0.1, 0.12, -0.12], [2.1, -5.4, -1.4, 0.3, 4, 0], [2.1, -6, -1.4, 0, 4, 0],
  ],
};
/** No celular em pé, os aparelhos ficam em cima e o texto embaixo. */
const EM_PE: Record<Aparelho, Pose[]> = {
  cel: [
    [0.7, -2.4, -1, 0.3, Math.PI + 0.5, 0.35],
    [0.08, 0.74, -0.7, -0.1, -0.42, 0.12],
    [-0.02, 0.86, 2.4, -0.3, 0.32, -0.13],
    [0.02, 0.5, 2.1, 0.12, -0.3, 0.08],
    [0.02, 0.56, 1.6, -0.12, 0.36, -0.1],
    [0, 0.3, -0.25, 0, -0.2 - VOLTA, 0.04],
    [-3.4, 1.2, -1.5, 0, 0.8 - VOLTA, -0.1],
    [-0.5, 0.02, 0.6, -0.04, 0.3 - VOLTA, 0],
  ],
  note: [
    [0, -3, -2, 0.5, 0.9, 0], [0, -3, -2, 0.5, 0.9, 0], [0, -3, -2, 0.5, 0.9, 0], [0, -3, -2, 0.5, 0.9, 0], [0, -3, -2, 0.5, 0.9, 0],
    [0.3, -3, -1, 0.7, 1.1, 0], [0, 0.04, -0.1, 0.24, -0.38, 0], [0, 0.62, -0.5, 0.16, 0, 0],
  ],
  tab: [
    [3, 0.6, -2, 0, -1.2, 0], [3, 0.6, -2, 0, -1.2, 0], [3, 0.6, -2, 0, -1.2, 0], [3, 0.6, -2, 0, -1.2, 0], [3, 0.6, -2, 0, -1.2, 0], [3, 0.6, -2, 0, -1.2, 0],
    [2.6, 0.5, -1, 0, -1.4, 0], [0.38, -0.02, 0.45, -0.04, -0.34, 0],
  ],
  taca: [
    [0, -5, -1.2, 0, -4, 0], [0, -5, -1.2, 0, -4, 0], [0, -5, -1.2, 0, -4, 0], [0, -5, -1.2, 0, -4, 0], [0, -4.6, -1.2, 0.3, -4, 0],
    [0, 0.9, -1.2, 0.1, 0.1, -0.06], [0, -4.6, -1.2, 0.3, 4, 0], [0, -5, -1.2, 0, 4, 0],
  ],
};

const suave = (t: number) => { const v = Math.min(1, Math.max(0, t)); return v * v * (3 - 2 * v); };
const prende = (p: number) => Math.min(CENAS - 1, Math.max(-1, p));
/** O caminho entre duas cenas: descansa perto de cada parada e anda no meio. */
const andar = (t: number) => suave((t - 0.16) / 0.68);

export function poseEm(quem: Aparelho, p: number, emPe: boolean): Pose {
  const v = prende(p), i = Math.min(Math.floor(v), CENAS - 2), t = andar(v - i), poses = (emPe ? EM_PE : DEITADO)[quem];
  return poses[i + 1].map((a, k) => a + (poses[i + 2][k] - a) * t) as Pose;
}
/** De 0 (notebook fechado) a 1 (aberto). */
export const aberturaEm = (p: number) => suave((p - 4.4) / 0.55);

const NA_CENA: Tela[] = ["inicio", "cartela", "pote", "provocar", "rank", "rank", "rank"];
export function telaEm(p: number): { de: Tela; para: Tela; quanto: number } {
  const v = Math.max(0, prende(p)), i = Math.min(Math.floor(v), CENAS - 2);
  return { de: NA_CENA[i], para: NA_CENA[i + 1], quanto: suave((v - i - 0.42) / 0.16) };
}

/** A cena em que o mês acaba: a taça, os raios e o papel picado aparecem com ela. De 0 a 1. */
export const VENCEDOR = 4;
export const festaEm = (p: number) => 1 - suave((Math.abs(p - VENCEDOR) - 0.22) / 0.4);

/** O fundo acompanha a cena. O texto é sempre claro: as cores aqui passam de 4,5 de contraste com ele. */
const FUNDOS = [[20, 16, 12], [20, 16, 12], [122, 66, 24], [20, 16, 12], [138, 78, 30], [20, 16, 12], [20, 16, 12]];
export function fundoEm(p: number) {
  const v = Math.max(0, prende(p)), i = Math.min(Math.floor(v), CENAS - 2), t = andar(v - i);
  return `rgb(${FUNDOS[i].map((a, k) => Math.round(a + (FUNDOS[i + 1][k] - a) * t)).join(" ")})`;
}
