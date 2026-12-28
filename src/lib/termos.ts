/** Mudou algo importante nos Termos ou na Política? Troque a data: todos aceitam de novo ao abrir o Juntô. Se foi só um detalhe, troque apenas VERSAO_ESCRITA. */
export const VERSAO = "2026-12-27-4";
export const VERSAO_ESCRITA = "27 de dezembro de 2026 (quinta versão do dia)";
export const RESPONSAVEL = "Matheus Espírito Santo dos Santos";
/** O Gmail do Juntô, que também manda os códigos. É público nos documentos. */
export const contato = () => process.env.EMAIL_USUARIO ?? "contato@exemplo.com";
