/** Com `avisoNaoConta`, um aviso como o Desfazer não segura.
 * A pessoa está digitando, numa janela, com um aviso na tela ou fora do Cofrinho: não é hora de aparecer nada. */
export const ocupado = (avisoNaoConta = false) =>
  document.hidden || !!document.activeElement?.matches("input, select, textarea") || document.querySelector(avisoNaoConta ? "[role=dialog]" : "[role=dialog], .fixed.z-50 > *") !== null;
