/** Da esquerda para a direita, na ordem do menu. As telas de dentro ficam ao lado da aba delas. */
export const ORDEM = ["/", "/minha-meta", "/nos-dois", "/nos-dois/cartela", "/ranking", "/trofeus"];

const VIZINHAS: Record<string, [antes: string | null, depois: string | null]> = {
  "/": [null, "/nos-dois"],
  "/minha-meta": ["/", "/nos-dois"],
  "/nos-dois": ["/", "/ranking"],
  "/nos-dois/cartela": ["/nos-dois", "/ranking"],
  "/ranking": ["/nos-dois", "/trofeus"],
  "/trofeus": ["/ranking", null],
};

/** Para onde o dedo leva: arrastar para a direita (dx positivo) traz a tela de antes. */
export const vizinha = (caminho: string, dx: number): string | null => VIZINHAS[caminho]?.[dx > 0 ? 0 : 1] ?? null;

/** Soltou o dedo: foi um deslize de verdade ou só um esbarrão? `v` em pixels por milissegundo. */
export const foiLonge = (dx: number, v: number, largura: number): boolean =>
  Math.abs(dx) > Math.min(90, largura * 0.22) || (Math.abs(dx) > 36 && Math.abs(v) > 0.45 && Math.sign(v) === Math.sign(dx));
