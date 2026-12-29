import { META_MAXIMA, reais } from "./regras";

/** O que o passeio precisa saber do casal. Muda enquanto a pessoa anda por ele. */
export type Situacao = {
  eu: string; par: string | null; convidou: boolean;
  /** `minha`: a parte da pessoa, em reais. */
  objetivo: { nome: string; valor: number; minha: number } | null;
  /** O par propôs outra divisão e espera resposta. */
  proposta: boolean;
  temCartela: boolean; temMarcas: boolean;
};

export type Passo = {
  chave: string;
  /** Em que tela e o que ele aponta. Sem alvo, o balão fica no meio. */
  tela: string; alvo?: string;
  titulo: string; texto: string;
  /** Texto do botão de seguir. Nulo: só segue quando a pessoa fizer o que o passo pede. */
  botao?: string | null;
  /** A pessoa digita algo: o campo vem no próprio cartão, no alto da tela, longe do teclado. O valor vai para o formulário da página. */
  campo?: "nome" | "valor";
  /** A pessoa pode mexer no que está destacado. */
  mexe?: boolean;
  /** O vizinho encosta no alvo: o destaque fica do tamanho exato dele, ou só na altura quando o vizinho está em cima ou embaixo. */
  justo?: true | "altura";
  treino?: boolean;
  humor?: "pedindo" | "feliz" | "piscando";
};

/** Liga a cartela à meta do casal. Ninguém digita outro valor: a cartela já é a parte da pessoa. */
export const falaDaCartela = ({ objetivo: o }: Situacao): string =>
  !o ? "Ela é a sua parte da meta. Toque no botão e veja o valor virar bolinhas."
    : `Sua parte de ${o.nome} é ${reais(o.minha)}. ${o.minha > META_MAXIMA ? `Cada cartela vai até ${reais(META_MAXIMA)}: ao completar uma, você monta a próxima.` : "Toque no botão e veja esse valor virar bolinhas."}`;

const META = ["nome", "valor", "divisao", "salvar"];

/** Passos que deixam de fazer sentido no meio do caminho: a meta foi criada (até pelo par), a cartela foi montada, a proposta foi respondida. */
export const jaFeito = (chave: string, s: Situacao): boolean =>
  META.includes(chave) ? s.objetivo !== null : chave === "montar" ? s.temCartela : chave === "proposta" ? !s.proposta : false;

/** Onde retomar depois de recarregar. O que estava escrito na meta se perdeu com a página: volta ao primeiro campo, em vez de chegar ao Salvar sem nome. */
export const retomar = (antes: string | null, passos: Passo[]): string =>
  antes === "fim" ? antes : !passos.some((p) => p.chave === antes) ? "oi" : META.includes(antes!) ? META[0] : antes!;

/** Só quem já tem o básico pode pular: sem meta e sem cartela, o Juntô não tem o que mostrar. */
export const podePular = (s: Situacao): boolean => s.temCartela;

/** O passeio, montado para a situação de quem está entrando. */
export function roteiro(s: Situacao): Passo[] {
  const par = s.par ?? "seu par", doPar = s.par ? `de ${s.par}` : "do seu par", paraPar = s.par ?? "o seu par";
  const passos: (Passo | false)[] = [
    ...(s.objetivo ? [
      { chave: "meta", tela: "/", alvo: ".cf-rumo, .cf-abertura", titulo: `A meta de vocês: ${s.objetivo.nome}`, texto: `Ela custa ${reais(s.objetivo.valor)}. Tudo o que você e ${par} guardarem enche esta barra.`, humor: "feliz" as const },
      s.proposta && { chave: "proposta", tela: "/", alvo: ".cf-proposta", titulo: `${s.par} sugeriu uma divisão`, texto: "Veja quanto fica para cada um e responda. A divisão só muda se os dois aceitarem.", botao: "Decido depois", mexe: true },
    ] : [
      { chave: "nome", tela: "/", titulo: "Primeiro, o sonho", texto: "Para que vocês estão guardando? Escreva do jeito que vocês falam em casa.", campo: "nome" as const },
      { chave: "valor", tela: "/", titulo: "Quanto custa?", texto: "Pode ser um valor aproximado. Dá para mudar depois.", campo: "valor" as const },
      { chave: "divisao", tela: "/", alvo: "[data-passo=divisao]", titulo: "Quanto cabe a cada um?", texto: "Meio a meio, ou mais para quem pode mais. Toque nas opções e veja os reais mudando.", mexe: true },
      { chave: "salvar", tela: "/", alvo: "[data-passo=salvar]", titulo: "Tudo certo? Salve a meta", texto: `Ela aparece para você e para ${paraPar}. A data e a foto podem ficar para depois.`, botao: null, mexe: true, humor: "feliz" as const },
    ]),
    ...(s.temCartela ? [] : [
      { chave: "montar", tela: "/", alvo: "[data-passo=montar]", titulo: "Agora, a sua cartela", texto: falaDaCartela(s), botao: null, mexe: true },
    ]),
    { chave: "bolinha", tela: "/", alvo: ".cf-grade .cf-bola:not(.cheia)", titulo: "Cada bolinha é um valor", texto: "Guardou R$ 5? Marque uma de 5. Guardou R$ 100? Marque uma de 100. O dinheiro fica na conta de vocês: o Juntô só anota." },
    { chave: "treino", tela: "/", titulo: "Sua vez de tentar", texto: "Você guardou R$ 35 hoje. Que bolinhas você marca?", treino: true },
    { chave: "extra", tela: "/", alvo: "[data-passo=extra]", justo: "altura", titulo: "Sem fazer conta", texto: "Entrou um dinheiro a mais? Digite o total aqui, e o Juntô escolhe as bolinhas por você." },
    { chave: "pote", tela: "/", alvo: ".cf-juntos", titulo: "O pote é dos dois", texto: `Cada ovinho marcado vira um passarinho e cai aqui, os seus e os ${doPar}, cada qual na sua cor. Quando o outro guarda, você vê na hora.`, humor: "feliz" },
    { chave: "pessoal", tela: "/", alvo: ".cf-chave .cf-pessoal, .cf-acoes-pessoal", justo: true, titulo: "E tem uma só sua", texto: `Aqui você cria uma meta pessoal. ${s.par ?? "Seu par"} não vê, então serve até para um presente.`, humor: "piscando", botao: "Ir para Nós dois" },
    !s.par && { chave: "convite", tela: "/nos-dois", alvo: "#convite", titulo: s.convidou ? "O convite já foi" : "Chame o seu par", texto: s.convidou ? "Assim que a pessoa aceitar, vocês dois aparecem aqui. Se ela não achar o e-mail, mande de novo." : "Mande por e-mail ou pelo WhatsApp. A pessoa só escolhe o nome e a senha." },
    { chave: "divisao-dos-dois", tela: "/nos-dois", alvo: "#divisao", titulo: "A parte de cada um", texto: "Veja quanto cada um já fez da sua parte. Quer outra divisão? Um propõe e o outro aceita." },
    { chave: "caminho", tela: "/nos-dois", alvo: "#caminho li", titulo: "O caminho até lá", texto: "A cada 25% da meta, vocês guardam uma foto e abrem os bilhetes que um deixou para o outro." },
    s.temMarcas && { chave: "dinheiro", tela: "/nos-dois", alvo: "#dinheiro", titulo: "O dinheiro de verdade", texto: "Precisou tirar, ou o dinheiro rendeu? Anote aqui, para o pote bater com a conta de vocês." },
    { chave: "avisos", tela: "/nos-dois", alvo: "#avisos", titulo: "Um lembrete no celular", texto: `Ligue os avisos para saber quando ${par} guardar e para não esquecer do seu dia.`, },
    { chave: "cor", tela: "/nos-dois", alvo: "#cor .cf-cores", titulo: "Deixe com a sua cara", texto: "Escolha a cor dos seus passarinhos no pote. O Juntô inteiro muda junto, e dá para voltar ao padrão quando quiser.", mexe: true, humor: "feliz", botao: "Ver o ranking" },
    { chave: "ranking", tela: "/ranking", alvo: "[data-passo=ranking]", titulo: "Quem está na frente?", texto: "Todo mês começa uma disputa nova. Vale quanto cada um andou na própria parte, então quem ganha menos também pode vencer.", humor: "piscando", botao: "Ver os troféus" },
    { chave: "trofeus", tela: "/trofeus", alvo: "[data-passo=trofeus]", titulo: "Troféus para erguer", texto: "Estes são os primeiros da estante, e a primeira bolinha já vale um. No alto da tela, o placar mostra quem tem mais.", humor: "feliz", botao: "Terminar" },
  ];
  return passos.filter((p): p is Passo => p !== false);
}

/** O treino das bolinhas: quanto falta, ou quanto passou, para fechar o valor pedido. */
export function falaDoTreino(soma: number, alvo: number): string {
  if (soma === alvo) return "Isso! É só isso que você faz no dia a dia.";
  if (soma > alvo) return `Passou ${reais(soma - alvo)}. Toque numa bolinha para desmarcar.`;
  return soma === 0 ? "Toque nas bolinhas. É só um treino, nada fica salvo." : `Marcou ${reais(soma)}. Faltam ${reais(alvo - soma)}.`;
}
