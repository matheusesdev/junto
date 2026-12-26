/** A pessoa está digitando, numa janela, com um aviso na tela ou fora do Cofrinho: não é hora de aparecer nada. */
export const ocupado = () =>
  document.hidden || !!document.activeElement?.matches("input, select, textarea") || document.querySelector("[role=dialog], .fixed.z-50 > *") !== null;
