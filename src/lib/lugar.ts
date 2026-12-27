/** A conta de onde ficam a luz e o balão do passeio. Sem navegador, para dar para testar. */

export type Entrada = {
  /** A faixa da tela que se enxerga: sem teclado, sem entalhe. */
  topo: number; base: number;
  /** O alvo, medido na tela, e a altura do balão. */
  alvo: { topo: number; altura: number };
  balao: number;
  /** Folga da luz em volta do alvo. */
  folga: number;
};

/** Entre a luz e o balão: cabem a seta e a carinha, que passa da borda. */
export const VAO = 22;

/** Quanto do alvo cabe acima do balão. */
export const espaco = ({ topo, base, balao, folga }: Omit<Entrada, "alvo">): number => Math.max(0, base - topo - balao - VAO - folga * 2);

/** Quanto rolar a página para o alvo caber com o balão embaixo dele. Alvo mais alto que o espaço começa pelo topo e depois pode passear: só corrige se sair da janela. */
export function rolar(e: Entrada, chegando = false): number {
  const livre = espaco(e), cabe = Math.min(e.alvo.altura, livre);
  const alto = e.topo + e.folga + (livre - cabe) / 2;
  const baixo = alto - (e.alvo.altura - cabe);
  return chegando || e.alvo.topo > alto ? e.alvo.topo - alto : e.alvo.topo < baixo ? e.alvo.topo - baixo : 0;
}

/** Depois de rolar: a luz pega só a parte do alvo que cabe, e o balão vem logo abaixo, sem encostar. */
export function colocar(e: Entrada): { luz: [topo: number, base: number]; balao: number } {
  const teto = e.topo + e.folga, chao = teto + espaco(e);
  const de = Math.min(Math.max(e.alvo.topo, teto), chao), ate = Math.max(de, Math.min(e.alvo.topo + e.alvo.altura, chao));
  return { luz: [de - e.folga, ate + e.folga], balao: Math.min(ate + e.folga + VAO, e.base - e.balao) };
}
