/** Mudou algo importante nos Termos ou na Política? Troque a data e conte a mudança em MUDANCAS: todos aceitam de novo ao abrir o Juntô, então junte várias mudanças numa versão só. Se foi só um detalhe, troque apenas VERSAO_ESCRITA. */
export const VERSAO = "2026-12-29";
export const VERSAO_ESCRITA = "29 de dezembro de 2026";
export const RESPONSAVEL = "Matheus Espírito Santo dos Santos";
/** O Gmail do Juntô, que também manda os códigos. É público nos documentos. */
export const contato = () => process.env.EMAIL_USUARIO ?? "contato@exemplo.com";

/** O que mudou em cada versão, da mais antiga para a mais nova. Quem já tinha aceitado lê só o que veio depois. */
export const MUDANCAS: { versao: string; texto: string }[] = [
  { versao: "2026-12-27-2", texto: "Cada um pode ter uma meta pessoal, que o par não vê, e convidar o par por e-mail." },
  { versao: "2026-12-27-3", texto: "Dá para contar um problema para nós, com imagens. A mensagem fica guardada para respondermos." },
  { versao: "2026-12-27-4", texto: "Quem cuida do Juntô passou a ter um painel com seu nome, os dias em que você usou o Juntô e as mensagens que você nos mandou. Ele não mostra valores, metas, bilhetes nem fotos." },
  { versao: "2026-12-29", texto: "Pelo painel, quem cuida do Juntô agora vê seu e-mail, quem é o seu par e o e-mail do convite aberto. Também pode mandar um e-mail de ajuda, convidar o seu par quando você pedir e excluir uma conta, sempre avisando o motivo por e-mail." },
];
export const mudancasDesde = (versao: string) => MUDANCAS.filter((m) => m.versao > versao).map((m) => m.texto);
