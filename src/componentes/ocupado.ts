/** Com `avisoNaoConta`, um aviso como o Desfazer não segura.
 * A pessoa está digitando, numa janela, com um aviso na tela, no passeio guiado ou fora do Juntô: não é hora de aparecer nada. */
export const ocupado = (avisoNaoConta = false) =>
  document.hidden || "passeio" in document.documentElement.dataset || !!document.activeElement?.matches("input, select, textarea") || document.querySelector(avisoNaoConta ? "[role=dialog]" : "[role=dialog], .fixed.z-50 > *") !== null;
