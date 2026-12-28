import type { Aposta, Objetivo } from "./jogo";
import { andamentoDaDupla, type MesEmDupla } from "./duplas";
import { andamentoDoPrazo, fraseDoPrazo, fraseDoRitmo } from "./prazo";
import { comparar, movimentos, paraObjetivo, saldo, type Conferencia, type Rendimento, type Retirada } from "./pote";
import { calcularPlacar, fraseDaPrevisao, hojeAqui, prever, VALORES, type Placar } from "./regras";
import { trofeusDe, type MarcaCompleta } from "./trofeus";

export type Dados = {
  nomes: [string, string];
  registros: MarcaCompleta[]; // do mais antigo ao mais novo
  cartelas: { lado: number; numero: number; meta: number }[];
  objetivo: Pick<Objetivo, "nome" | "valor" | "base" | "prazo"> | null;
  /** "guardem R$ 200 por mês". Sem isto, a conta sai por semana. */
  quanto?: string;
  /** De quantos em quantos dias o casal guarda. */
  folga?: number;
  apostas: Map<string, Pick<Aposta, "premio">>;
  retiradas: Retirada[];
  conferencias: Conferencia[];
  rendimentos: Rendimento[];
  emDupla: Map<string, Pick<MesEmDupla, "mes" | "meta">>;
};
export type Mes = { mes: string; valores: [number, number]; total: number; acumulado: number; bolinhas: number; placar: Placar; encerrado: boolean; premio: string | null; dupla: { meta: number; bateu: boolean; falta: number } | null };
export type Relatorio = ReturnType<typeof montarRelatorio>;

export const IDS: [number, number] = [1, 2];
export const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
const somar = (m: { valor: number }[]) => m.reduce((a, x) => a + x.valor, 0);
const doisLados = <T>(f: (id: number) => T) => IDS.map(f) as [T, T];
/** 0 é segunda-feira. */
const diaDaSemana = (dia: string) => (new Date(`${dia}T00:00:00Z`).getUTCDay() + 6) % 7;

function mesesEntre(de: string, ate: string) {
  const lista: string[] = [];
  for (let [ano, m] = de.split("-").map(Number); ; m === 12 ? (ano++, m = 1) : m++) {
    const mes = `${ano}-${String(m).padStart(2, "0")}`;
    lista.push(mes);
    if (mes >= ate) return lista;
  }
}

/** "Dez/26" */
export const mesCurto = (mes: string) => {
  const nomes = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  return `${nomes[Number(mes.slice(5, 7)) - 1]}/${mes.slice(2, 4)}`;
};
export const diaCurto = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}/${dia.slice(0, 4)}`;

/** Todos os números da planilha e do PDF saem daqui, para os dois nunca discordarem. */
export function montarRelatorio({ nomes, registros, cartelas, objetivo, apostas, retiradas, conferencias, rendimentos, emDupla, quanto, folga }: Dados, agora = new Date()) {
  const hoje = hojeAqui(agora);
  const mesAtual = hoje.slice(0, 7);
  const total = somar(registros);
  const mexeu = movimentos(retiradas, rendimentos);
  const pessoas = doisLados((id) => {
    const meus = registros.filter((r) => r.lado === id);
    return { id, nome: nomes[id - 1], total: somar(meus), bolinhas: meus.length };
  });

  let acumulado = 0;
  const meses: Mes[] = mesesEntre(registros[0]?.dia.slice(0, 7) ?? mesAtual, mesAtual).map((mes) => {
    const doMes = registros.filter((r) => r.dia.startsWith(mes));
    const soma = somar(doMes);
    acumulado += soma;
    const combinado = emDupla.get(mes);
    const dupla = combinado ? { meta: combinado.meta, ...andamentoDaDupla(doMes, combinado) } : null;
    return {
      mes, total: soma, acumulado, bolinhas: doMes.length, encerrado: mes < mesAtual,
      valores: doisLados((id) => somar(doMes.filter((r) => r.lado === id))),
      placar: calcularPlacar(doMes, IDS), premio: dupla ? null : (apostas.get(mes)?.premio ?? null),
      dupla: dupla && { meta: dupla.meta, bateu: dupla.bateu, falta: dupla.falta },
    };
  });

  const porDia = new Map<string, number>();
  for (const r of registros) porDia.set(r.dia, (porDia.get(r.dia) ?? 0) + r.valor);
  const maiorDia = [...porDia].reduce<{ dia: string; valor: number } | null>((a, [dia, valor]) => (!a || valor > a.valor ? { dia, valor } : a), null);

  const minhasCartelas = cartelas.map((c) => {
    const guardado = somar(registros.filter((r) => r.lado === c.lado && r.numero === c.numero));
    return { ...c, nome: nomes[c.lado - 1], guardado };
  });
  // Um segredo aparece no relatório quando alguém já descobriu.
  const todos = doisLados((id) => trofeusDe(registros, id, objetivo, mesAtual, mexeu, emDupla));
  const trofeus = todos[0].map((t, i) => {
    const donos = IDS.filter((_, k) => todos[k][i].ganhou);
    const segredo = t.grupo === "Secretos" && !donos.length;
    return { chave: t.chave, nome: segredo ? "Secreto" : t.nome, como: segredo ? "Só descobre quem consegue" : t.como, nivel: t.nivel, donos, quando: todos.map((l) => l[i].quando) };
  });

  const guardado = objetivo ? paraObjetivo(total, objetivo.base, mexeu) : 0;
  const plano = objetivo?.prazo && andamentoDoPrazo(objetivo.prazo, objetivo.valor, guardado, hoje, folga);
  const falta = objetivo ? Math.max(0, objetivo.valor - guardado) : 0;
  return {
    hoje, total, saldo: saldo(total, mexeu), rendeu: somar(rendimentos), pessoas, meses, maiorDia, trofeus,
    hora: new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(agora),
    registros: registros.map((r) => ({ ...r, nome: nomes[r.lado - 1] })),
    retiradas, rendimentos,
    // A diferença da última pode já ter sido acertada, anotando rendimento, retirada ou bolinha.
    conferencias: conferencias.map((c, i) => {
      const r = comparar(c);
      const acertou = i === conferencias.length - 1 && r.tipo !== "bateu" && comparar({ valor: c.valor, esperado: saldo(total, mexeu) }).tipo === "bateu";
      return { ...c, resultado: acertou ? `${r.frase}, já acertado` : r.frase };
    }),
    cartelas: minhasCartelas,
    diasGuardando: porDia.size,
    esteMes: meses[meses.length - 1],
    mesPassado: meses[meses.length - 2]?.total ?? 0,
    melhorMes: meses.reduce((a, m) => (m.total > a.total ? m : a)),
    semana: DIAS.map((dia, i) => ({ dia, valores: doisLados((id) => somar(registros.filter((r) => r.lado === id && diaDaSemana(r.dia) === i))) })),
    valores: VALORES.map((valor) => ({ valor, quantas: doisLados((id) => registros.filter((r) => r.lado === id && r.valor === valor).length) })),
    placar: calcularPlacar(registros, IDS),
    objetivo: objetivo && {
      ...objetivo, guardado, falta,
      frase: falta ? fraseDaPrevisao(prever(registros, falta, hoje), hoje, "vocês chegam lá") + (plano ? ` ${fraseDoPrazo(plano, objetivo.prazo!.ate, quanto)} ${fraseDoRitmo(plano) ?? ""}`.trimEnd() : "") : "Meta alcançada!",
    },
  };
}
