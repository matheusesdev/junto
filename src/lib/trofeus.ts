import type { Objetivo } from "./jogo";
import { paraObjetivo, type Movimento } from "./pote";
import { campeoes, mesAnterior, milhar, reais, semanaDe, type Marca } from "./regras";

/** Marca com o que os troféus precisam. `parte`: quanto da cartela estava completo depois dela, de 0 a 1. */
export type MarcaCompleta = Marca & { hora: string; numero: number; parte: number };

export const NIVEIS = ["bronze", "prata", "ouro", "diamante"] as const;
export type Nivel = (typeof NIVEIS)[number];
export const GRUPOS = ["Primeiros passos", "Constância", "Quanto guardou", "Cartelas", "Duelo", "Os dois juntos", "Secretos"] as const;

const MEDIDAS = [
  "bolinhas", "valores", "cem", "dias", "semanas", "maiorDia", "maiorMes", "total", "parte", "cheias",
  "vitorias", "goleadas", "seguidas", "mesmoDia", "juntos", "objetivo", "emDupla", "coruja", "cedo", "sexta",
] as const;
type Medida = (typeof MEDIDAS)[number];
type Unidade = "bolinha" | "dia" | "semana" | "mês" | "cartela" | "valor" | "R$" | "%";
type Regra = { chave: string; nome: string; como: string; fala: string; nivel: Nivel; grupo: (typeof GRUPOS)[number]; medida: Medida; alvo: number; unidade?: Unidade };

/** As chaves ficam guardadas no banco: não mude as que já existem. */
const REGRAS: Regra[] = [
  { chave: "primeira", nome: "Primeira bolinha", como: "Marcar uma bolinha", fala: "A primeira! Tudo começa assim.", nivel: "bronze", grupo: "Primeiros passos", medida: "bolinhas", alvo: 1 },
  { chave: "dez", nome: "Esquentando", como: "Marcar 10 bolinhas", fala: "Dez! O pote já sentiu a diferença.", nivel: "bronze", grupo: "Primeiros passos", medida: "bolinhas", alvo: 10, unidade: "bolinha" },
  { chave: "colecao", nome: "Coleção completa", como: "Marcar uma bolinha de cada valor", fala: "Uma de cada. Que coleção chique!", nivel: "bronze", grupo: "Primeiros passos", medida: "valores", alvo: 5, unidade: "valor" },
  { chave: "cem", nome: "Nota de cem", como: "Marcar uma bolinha de 100", fala: "Cenzão de uma vez? Que chique.", nivel: "bronze", grupo: "Primeiros passos", medida: "cem", alvo: 1 },
  { chave: "cinquenta", nome: "Mão firme", como: "Marcar 50 bolinhas", fala: "Cinquenta! O pote tá ficando pesado.", nivel: "prata", grupo: "Primeiros passos", medida: "bolinhas", alvo: 50, unidade: "bolinha" },
  { chave: "centena", nome: "Centena", como: "Marcar 100 bolinhas", fala: "Cem bolinhas. Eu rolei de emoção.", nivel: "ouro", grupo: "Primeiros passos", medida: "bolinhas", alvo: 100, unidade: "bolinha" },

  { chave: "dias3", nome: "Três em seguida", como: "Guardar 3 dias seguidos", fala: "Um, dois, três… não para não!", nivel: "bronze", grupo: "Constância", medida: "dias", alvo: 3, unidade: "dia" },
  { chave: "dias7", nome: "Semana perfeita", como: "Guardar 7 dias seguidos", fala: "Sete dias sem falhar. Casa comigo?", nivel: "ouro", grupo: "Constância", medida: "dias", alvo: 7, unidade: "dia" },
  { chave: "semanas4", nome: "Pegou o ritmo", como: "Guardar 4 semanas seguidas", fala: "Agora virou costume, hein?", nivel: "prata", grupo: "Constância", medida: "semanas", alvo: 4, unidade: "semana" },
  { chave: "semanas12", nome: "Não larga mais", como: "Guardar 12 semanas seguidas", fala: "Isso já é relacionamento sério.", nivel: "ouro", grupo: "Constância", medida: "semanas", alvo: 12, unidade: "semana" },
  { chave: "semanas26", nome: "Meio ano firme", como: "Guardar 26 semanas seguidas", fala: "Meio ano! Tô sem palavras. Mentira, tenho várias.", nivel: "diamante", grupo: "Constância", medida: "semanas", alvo: 26, unidade: "semana" },

  { chave: "dia", nome: "Dia de rei", como: `Guardar ${reais(200)} num dia só`, fala: "Hoje quem manda é você.", nivel: "prata", grupo: "Quanto guardou", medida: "maiorDia", alvo: 200, unidade: "R$" },
  { chave: "dia500", nome: "Chuva de dinheiro", como: `Guardar ${reais(500)} num dia só`, fala: "Assaltou um banco? Não quero saber.", nivel: "ouro", grupo: "Quanto guardou", medida: "maiorDia", alvo: 500, unidade: "R$" },
  { chave: "mes500", nome: "Mês gordo", como: `Guardar ${reais(500)} num mês`, fala: "O pote até engordou esse mês.", nivel: "prata", grupo: "Quanto guardou", medida: "maiorMes", alvo: 500, unidade: "R$" },
  { chave: "mil", nome: "Clube do mil", como: `Juntar ${reais(1000)}`, fala: "Bem-vindos ao clube. Sou eu na porta.", nivel: "prata", grupo: "Quanto guardou", medida: "total", alvo: 1000, unidade: "R$" },
  { chave: "cincomil", nome: "Cofre forte", como: `Juntar ${reais(5000)}`, fala: "Vou precisar de um segurança.", nivel: "ouro", grupo: "Quanto guardou", medida: "total", alvo: 5000, unidade: "R$" },
  { chave: "dezmil", nome: "Cinco dígitos", como: `Juntar ${reais(10000)}`, fala: "Dez mil. Me belisca!", nivel: "diamante", grupo: "Quanto guardou", medida: "total", alvo: 10000, unidade: "R$" },

  { chave: "metade", nome: "Meio caminho", como: "Chegar à metade da cartela", fala: "Metade já foi. A outra tá com medo.", nivel: "bronze", grupo: "Cartelas", medida: "parte", alvo: 50, unidade: "%" },
  { chave: "completa", nome: "Cartela cheia", como: "Completar uma cartela", fala: "Não sobrou uma bolinha pra contar história.", nivel: "ouro", grupo: "Cartelas", medida: "parte", alvo: 100, unidade: "%" },
  { chave: "bis", nome: "Bis", como: "Completar duas cartelas", fala: "De novo! De novo!", nivel: "diamante", grupo: "Cartelas", medida: "cheias", alvo: 2, unidade: "cartela" },

  { chave: "vitoria", nome: "Primeira vitória", como: "Vencer um mês em que os dois guardaram", fala: "Ganhou! Agora cobra a aposta.", nivel: "prata", grupo: "Duelo", medida: "vitorias", alvo: 1 },
  { chave: "goleada", nome: "Goleada", como: "Vencer um mês por 4 a 0", fala: "Quatro a zero? Teve dó não?", nivel: "ouro", grupo: "Duelo", medida: "goleadas", alvo: 1 },
  { chave: "tri", nome: "É tri!", como: "Vencer 3 meses seguidos", fala: "Tricampeonato! Já pode dar entrevista.", nivel: "diamante", grupo: "Duelo", medida: "seguidas", alvo: 3, unidade: "mês" },

  { chave: "dupla", nome: "Dupla dinâmica", como: "Os dois guardarem no mesmo dia", fala: "No mesmo dia? Que sintonia!", nivel: "bronze", grupo: "Os dois juntos", medida: "mesmoDia", alvo: 1 },
  { chave: "grude", nome: "Grude", como: "Os dois guardarem no mesmo dia 10 vezes", fala: "Nem pra guardar vocês desgrudam.", nivel: "prata", grupo: "Os dois juntos", medida: "mesmoDia", alvo: 10, unidade: "dia" },
  { chave: "time", nome: "Time dos cinco mil", como: `Juntar ${reais(5000)}, somando os dois`, fala: "Isso que é parceria.", nivel: "ouro", grupo: "Os dois juntos", medida: "juntos", alvo: 5000, unidade: "R$" },
  { chave: "umtime", nome: "Um time só", como: "Bater a meta de um mês em dupla", fala: "Largaram a briga e deram um show.", nivel: "ouro", grupo: "Os dois juntos", medida: "emDupla", alvo: 1 },
  { chave: "sonho", nome: "Sonho realizado", como: "Alcançar o objetivo de vocês", fala: "Conseguiram! Me leva junto?", nivel: "diamante", grupo: "Os dois juntos", medida: "objetivo", alvo: 100, unidade: "%" },

  { chave: "coruja", nome: "Coruja", como: "Guardar entre meia-noite e 5h", fala: "Guardou e agora vai dormir, vai!", nivel: "prata", grupo: "Secretos", medida: "coruja", alvo: 1 },
  { chave: "cedo", nome: "Caiu da cama", como: "Guardar entre 5h e 7h", fala: "Nem o galo acordou ainda.", nivel: "prata", grupo: "Secretos", medida: "cedo", alvo: 1 },
  { chave: "sexta", nome: "Sextou no pote", como: "Guardar numa sexta, depois das 18h", fala: "Trocou o barzinho por mim? Chorei.", nivel: "prata", grupo: "Secretos", medida: "sexta", alvo: 1 },
];
export const CHAVES = REGRAS.map((r) => r.chave);

export type Trofeu = Pick<Regra, "chave" | "nome" | "como" | "fala" | "nivel" | "grupo"> & {
  ganhou: boolean;
  /** Dia em que foi ganho, ou null se ainda não foi ou não dá para saber. */
  quando: string | null;
  parte: number; // de 0 a 1
  /** "3 de 7 dias". Vazio nos que são de uma vez só. */
  andamento: string;
  /** O que falta, "4 dias". */
  falta: string;
};

const PLURAL: Record<string, string> = { mês: "meses", valor: "valores" };
function medir(n: number, u: Unidade) {
  if (u === "R$") return reais(n);
  if (u === "%") return `${n}%`;
  return `${milhar(n)} ${n === 1 ? u : (PLURAL[u] ?? `${u}s`)}`;
}
const diaNumero = (dia: string) => Date.parse(dia) / 86_400_000;

/** Percorre as marcas uma vez, da mais antiga à mais nova, e anota o dia em que cada troféu saiu. */
export function trofeusDe(marcas: MarcaCompleta[], id: number, objetivo: Pick<Objetivo, "valor" | "base"> | null, mesAtual: string, movimentos: Movimento[] = [], emDupla: Map<string, { meta: number }> = new Map()): Trofeu[] {
  const m = Object.fromEntries(MEDIDAS.map((k) => [k, 0])) as Record<Medida, number>;
  const quando = new Map<string, string>();
  const conferir = (dia: string) => {
    for (const r of REGRAS) if (!quando.has(r.chave) && m[r.medida] >= r.alvo) quando.set(r.chave, dia);
  };
  const subir = (k: Medida, n: number) => { m[k] = Math.max(m[k], n); };

  // Meses encerrados valem a partir do dia 1 do seguinte. Só contam os que os dois jogaram.
  let sequencia = 0, ultimo = "";
  const resultados = campeoes(marcas, [1, 2], mesAtual, emDupla).reverse().map((c) => {
    const valeu = c.lider === id && c.disputas[0].valores.every((v) => v > 0);
    // Um mês em dupla no meio não quebra a sequência.
    let antes = mesAnterior(c.mes);
    while (emDupla.has(antes)) antes = mesAnterior(antes);
    sequencia = valeu ? (antes === ultimo ? sequencia + 1 : 1) : 0;
    if (valeu) ultimo = c.mes;
    return { mes: c.mes, valeu, goleada: valeu && Math.max(...c.pontos) === 4, sequencia };
  });
  const encerrar = (ate: string) => {
    while (resultados.length && resultados[0].mes < ate) {
      const r = resultados.shift()!;
      if (!r.valeu) continue;
      m.vitorias++;
      if (r.goleada) m.goleadas++;
      subir("seguidas", r.sequencia);
      const [ano, mes] = r.mes.split("-").map(Number);
      conferir(new Date(Date.UTC(ano, mes, 1)).toISOString().slice(0, 10));
    }
  };

  const valores = new Set<number>(), cheias = new Set<number>();
  const quemNoDia = new Map<string, Set<number>>(), porMes = new Map<string, number>();
  let dia = "", mes = "", noDia = 0, noMes = 0, diasSeguidos = 0, semanasSeguidas = 0;
  // O que saiu para outra coisa conta contra o objetivo só dali em diante: um já alcançado não se perde.
  const saidas = movimentos.filter((r) => !r.doObjetivo);
  let fora = 0;
  const rumo = () => { if (objetivo) subir("objetivo", Math.floor((Math.max(0, m.juntos - objetivo.base - fora) / objetivo.valor) * 100)); };
  /** Aplica o que saiu e o que rendeu até este momento. Um rendimento também pode alcançar o objetivo. */
  const mover = (ate: string) => {
    while (saidas.length && saidas[0].dia + saidas[0].hora <= ate) {
      const s = saidas.shift()!;
      fora += s.valor;
      rumo();
      conferir(s.dia);
    }
  };
  if (objetivo?.base) m.objetivo = 100; // já alcançaram um antes; o dia se perdeu
  for (const x of marcas) {
    encerrar(x.dia.slice(0, 7));
    mover(x.dia + x.hora);
    m.juntos += x.valor;
    rumo();
    const dupla = emDupla.get(x.dia.slice(0, 7));
    if (dupla) {
      const soma = (porMes.get(x.dia.slice(0, 7)) ?? 0) + x.valor;
      porMes.set(x.dia.slice(0, 7), soma);
      if (soma >= dupla.meta) m.emDupla = 1;
    }
    const quem = quemNoDia.get(x.dia) ?? new Set<number>();
    if (!quem.has(x.usuarioId) && quem.add(x.usuarioId).size === 2) m.mesmoDia++;
    quemNoDia.set(x.dia, quem);
    if (x.usuarioId === id) {
      if (x.dia !== dia) {
        const semanas = dia ? semanaDe(x.dia) - semanaDe(dia) : 2;
        if (semanas) semanasSeguidas = semanas === 1 ? semanasSeguidas + 1 : 1;
        diasSeguidos = dia && diaNumero(x.dia) - diaNumero(dia) === 1 ? diasSeguidos + 1 : 1;
        dia = x.dia;
        noDia = 0;
      }
      if (x.dia.slice(0, 7) !== mes) { mes = x.dia.slice(0, 7); noMes = 0; }
      m.bolinhas++;
      m.total += x.valor;
      m.valores = valores.add(x.valor).size;
      if (x.valor === 100) m.cem = 1;
      subir("maiorDia", (noDia += x.valor));
      subir("maiorMes", (noMes += x.valor));
      subir("dias", diasSeguidos);
      subir("semanas", semanasSeguidas);
      subir("parte", Math.floor(x.parte * 100));
      if (x.parte >= 1) m.cheias = cheias.add(x.numero).size;
      const hora = Number(x.hora.slice(0, 2));
      if (hora < 5) m.coruja = 1;
      else if (hora < 7) m.cedo = 1;
      if (hora >= 18 && new Date(`${x.dia}T00:00:00Z`).getUTCDay() === 5) m.sexta = 1;
    }
    conferir(x.dia);
  }
  mover("9999");
  encerrar(mesAtual);
  // Ainda não alcançado: mostra onde está agora, não o ponto mais alto a que chegou.
  if (objetivo && m.objetivo < 100) m.objetivo = Math.floor((paraObjetivo(m.juntos, objetivo.base, movimentos) / objetivo.valor) * 100);

  return REGRAS.map(({ medida, alvo, unidade, ...r }) => {
    const tem = Math.min(m[medida], alvo);
    const ganhou = tem >= alvo;
    return {
      ...r, ganhou,
      quando: medida === "objetivo" && objetivo?.base ? null : (quando.get(r.chave) ?? null),
      parte: tem / alvo,
      andamento: unidade ? `${unidade === "R$" || unidade === "%" ? medir(tem, unidade) : tem} de ${medir(alvo, unidade)}` : "",
      falta: unidade ? medir(alvo - tem, unidade) : "",
    };
  });
}

/** Um segredo que a pessoa ainda não descobriu não conta como se ganha. */
export const esconder = <T extends Trofeu>(t: T): T =>
  t.grupo === "Secretos" && !t.ganhou ? { ...t, chave: `segredo-${CHAVES.indexOf(t.chave)}`, nome: "Secreto", como: "Só descobre quem consegue.", fala: "" } : t;

export const melhor = <T extends { nivel: Nivel }>(lista: T[]) => lista.reduce((a, t) => (NIVEIS.indexOf(t.nivel) > NIVEIS.indexOf(a.nivel) ? t : a));
