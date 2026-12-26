/** O caminho até o objetivo, em quartos. */
export const PARTES = [25, 50, 75, 100] as const;
export type Parte = (typeof PARTES)[number];
/** `foto` é a versão da imagem. */
export type Marco = { id: string; base: number; objetivo: string; parte: Parte; usuarioId: number; foto: string; frase: string; dia: string };

export const NOMES: Record<Parte, string> = { 25: "Um quarto do caminho", 50: "Metade do caminho", 75: "Três quartos", 100: "Chegamos!" };
export const FRASE_MAXIMA = 80;

export const valorDo = (parte: Parte, valor: number) => Math.ceil((valor * parte) / 100);
/** O marco mais adiantado a que chegaram, ou null antes do primeiro. */
export const chegaramA = (guardado: number, valor: number): Parte | null => PARTES.findLast((p) => guardado >= valorDo(p, valor)) ?? null;

/** Um número que só cresce: outro objetivo sempre vem depois. */
export const ordemDo = (base: number, parte: number) => base * 1000 + parte;

/** `texto` é null enquanto o bilhete está lacrado para quem vai receber. */
export type Bilhete = { id: string; de: number; base: number; objetivo: string; parte: Parte; dia: string; chegou: boolean; lido: boolean; texto: string | null };
export const BILHETE_MAXIMO = 500;

/** Os álbuns, do objetivo mais novo ao mais antigo, com fotos e bilhetes na ordem do caminho. */
export function albuns(marcos: Marco[], bilhetes: Bilhete[] = []) {
  const bases = [...new Set([...marcos, ...bilhetes].map((m) => m.base))].sort((a, b) => b - a);
  return bases.map((base) => {
    const fotos = marcos.filter((m) => m.base === base).sort((a, b) => a.parte - b.parte);
    const cartas = bilhetes.filter((b) => b.base === base).sort((a, b) => a.parte - b.parte || a.de - b.de);
    return { base, objetivo: (fotos[0] ?? cartas[0]).objetivo, fotos, bilhetes: cartas };
  });
}
