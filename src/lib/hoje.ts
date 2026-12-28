/** Os primeiros passos, na ordem em que fazem sentido. */
export type Passo = { chave: "bolinha" | "convite" | "objetivo" | "bilhete" | "avisos"; texto: string; href: string; feito: boolean };
export function primeirosPassos(d: { bolinha: boolean; objetivo: boolean; bilhete: boolean; avisos: boolean; convidou?: boolean }, par: string | null): Passo[] {
  const passos: Passo[] = [
    { chave: "bolinha", texto: "Marcar a primeira bolinha", href: "#cartela", feito: d.bolinha },
    { chave: "objetivo", texto: "Escolher a meta do casal", href: "/nos-dois#objetivo", feito: d.objetivo },
  ];
  if (!par) passos.splice(1, 0, { chave: "convite", texto: d.convidou ? "Convidar o seu par (falta aceitar)" : "Chamar o seu par", href: "/nos-dois#convite", feito: Boolean(d.convidou) });
  // O bilhete precisa de um objetivo e de alguém para ler.
  if (par) passos.push({ chave: "bilhete", texto: `Escrever um bilhete para ${par}`, href: d.objetivo ? "/nos-dois#caminho" : "/nos-dois#objetivo", feito: d.bilhete });
  passos.push({ chave: "avisos", texto: "Ligar os avisos no celular", href: "/nos-dois#avisos", feito: d.avisos });
  return passos;
}

export type Assunto = "passos" | "desafio" | "conferir" | "dupla" | "retrospectiva";
type Situacao = {
  passos: boolean; dupla: boolean; retrospectiva: boolean; conferir: boolean;
  desafio: { cumprido: boolean; faltamDias: number } | false | null; dia: number;
};
/** O que há para hoje, do mais importante ao menos. O primeiro é o que aparece com o cartão fechado. */
export function assuntosDeHoje({ passos, dupla, retrospectiva, conferir, desafio, dia }: Situacao): Assunto[] {
  const peso: [Assunto, number | false][] = [
    ["passos", passos && 0],
    ["desafio", desafio ? (desafio.cumprido ? 7 : desafio.faltamDias <= 1 ? 1 : 4) : false],
    ["conferir", conferir && (dia >= 25 ? 2 : 6)],
    ["dupla", dupla && 3],
    ["retrospectiva", retrospectiva && 5],
  ];
  return peso.filter((p): p is [Assunto, number] => p[1] !== false).sort((a, b) => a[1] - b[1]).map(([a]) => a);
}
