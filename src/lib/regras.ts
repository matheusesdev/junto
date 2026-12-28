export const VALORES = [5, 10, 20, 50, 100] as const;
export const META_MINIMA = 100;
export const META_MAXIMA = 20000;

/** Devolve a mensagem de erro, ou null se a meta serve. */
export function validarMeta(meta: number): string | null {
  if (!Number.isInteger(meta)) return "Digite o valor em reais, sem centavos.";
  if (meta < META_MINIMA || meta > META_MAXIMA)
    return `Escolha um valor entre ${reais(META_MINIMA)} e ${reais(META_MAXIMA)}.`;
  if (meta % 5 !== 0) return "O valor precisa terminar em 0 ou 5.";
  return null;
}

/** A meta válida mais próxima do que foi digitado. */
export const ajustarMeta = (meta: number) => Math.min(META_MAXIMA, Math.max(META_MINIMA, Math.round(meta / 5) * 5));

/** Lê "20000", "20.000" ou "R$ 20.000,00" colado; o que vem depois da vírgula são centavos. */
export function lerMeta(texto: string): number | null {
  const limpo = texto.split(",")[0].replace(/\D/g, "").slice(0, 6);
  return limpo ? Number(limpo) : null;
}

// Pontos feitos à mão: toLocaleString pode mudar entre servidor e celular.
export const milhar = (valor: number) => String(valor).replace(/\B(?=(\d{3})+$)/g, ".");
/** Com espaço que não quebra, para o "R$" nunca ficar sozinho no fim da linha. */
export const reais = (valor: number) => `R$\u00a0${milhar(valor)}`;

// Quantas bolinhas de cada valor entram no máximo, e que fatia da meta elas podem ocupar.
// O que sobra vai para as de 100, para metas altas não virarem centenas de bolinhas.
const MISTURA = [
  { valor: 5, maximo: 15, fatia: 0.05 },
  { valor: 10, maximo: 20, fatia: 0.1 },
  { valor: 20, maximo: 25, fatia: 0.2 },
  { valor: 50, maximo: 40, fatia: 0.35 },
];

export function gerarBolinhas(meta: number, sorteio: () => number = Math.random): number[] {
  const bolinhas: number[] = [];
  let resto = meta;
  for (const { valor, maximo, fatia } of MISTURA) {
    const quantas = Math.min(maximo, Math.floor((meta * fatia) / valor));
    for (let i = 0; i < quantas; i++) bolinhas.push(valor);
    resto -= quantas * valor;
  }
  for (const valor of [100, 50, 20, 10, 5]) {
    while (resto >= valor) {
      bolinhas.push(valor);
      resto -= valor;
    }
  }
  for (let i = bolinhas.length - 1; i > 0; i--) {
    const j = Math.floor(sorteio() * (i + 1));
    [bolinhas[i], bolinhas[j]] = [bolinhas[j], bolinhas[i]];
  }
  return bolinhas;
}

/** Uma bolinha marcada. `dia` é AAAA-MM-DD no horário de São Paulo. */
/** `meta` é contra quanto a bolinha compete: a parte da pessoa na meta do casal ou, sem ela, o valor da cartela. */
export type Marca = { lado: number; valor: number; dia: string; meta: number; /** Meses seguidos guardando, até o da marca. Só vem nos meses em que alguém guarda por mês (ritmo.ts). */ meses?: number };
export type ChaveDisputa = "total" | "dias" | "semanas" | "maiorDia";
/** Nas de dinheiro, `valores` é a porcentagem da própria meta e `quantias` são os reais. */
export type Disputa = { chave: ChaveDisputa; valores: [number, number]; quantias: [number, number] | null; vencedor: number | null };
/** `porMes`: a disputa de semanas seguidas virou a de meses seguidos. */
export type Placar = { porMes: boolean; disputas: Disputa[]; pontos: [number, number]; lider: number | null };

// 1970-01-05 foi segunda-feira (dia 4 da época): semanas vão de segunda a domingo.
export const semanaDe = (dia: string) => Math.floor((Date.parse(`${dia}T00:00:00Z`) / 86_400_000 - 4) / 7);

function maiorSequencia(dias: string[]): number {
  const semanas = [...new Set(dias.map(semanaDe))].sort((a, b) => a - b);
  let maior = 0;
  let atual = 0;
  semanas.forEach((s, i) => {
    atual = i > 0 && s === semanas[i - 1] + 1 ? atual + 1 : 1;
    maior = Math.max(maior, atual);
  });
  return maior;
}

/** Com duas casas, que é o que aparece na tela: quem parece empatado está empatado. O empurrãozinho anula o erro de soma. */
const porcento = (parte: number) => Math.round(parte * 10_000 + 1e-6) / 100;
export const mostrarPorcento = (n: number) => `${n.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;

function numerosDe(marcas: Marca[], lado: number, porMes: boolean) {
  const porDia = new Map<string, { valor: number; parte: number }>();
  for (const m of marcas) {
    if (m.lado !== lado) continue;
    const d = porDia.get(m.dia) ?? { valor: 0, parte: 0 };
    porDia.set(m.dia, { valor: d.valor + m.valor, parte: d.parte + m.valor / m.meta });
  }
  const dias = [...porDia.values()];
  const maior = dias.reduce((a, d) => (d.parte > a.parte ? d : a), { valor: 0, parte: 0 });
  const valor = dias.reduce((a, d) => a + d.valor, 0);
  return {
    valores: {
      total: porcento(dias.reduce((a, d) => a + d.parte, 0)),
      dias: porDia.size,
      semanas: porMes ? marcas.reduce((a, m) => (m.lado === lado ? Math.max(a, m.meses ?? 0) : a), 0) : maiorSequencia([...porDia.keys()]),
      maiorDia: porcento(maior.parte),
    } satisfies Record<ChaveDisputa, number>,
    quantias: { total: valor, maiorDia: maior.valor } as Partial<Record<ChaveDisputa, number>>,
  };
}

/** Cada um compete contra a própria meta: guardar 10% de uma meta pequena vale o mesmo que 10% de uma grande. */
export function calcularPlacar(marcas: Marca[], ids: [number, number]): Placar {
  const porMes = marcas.some((m) => m.meses !== undefined);
  const a = numerosDe(marcas, ids[0], porMes);
  const b = numerosDe(marcas, ids[1], porMes);
  const quemTemMais = (x: number, y: number) => (x === y ? null : x > y ? ids[0] : ids[1]);
  const disputas = (["total", "dias", "semanas", "maiorDia"] as const).map((chave) => ({
    chave,
    valores: [a.valores[chave], b.valores[chave]] as [number, number],
    quantias: a.quantias[chave] === undefined ? null : ([a.quantias[chave], b.quantias[chave]] as [number, number]),
    vencedor: quemTemMais(a.valores[chave], b.valores[chave]),
  }));
  const pontos = ids.map((id) => disputas.filter((d) => d.vencedor === id).length) as [number, number];
  return { porMes, disputas, pontos, lider: quemTemMais(pontos[0], pontos[1]) ?? quemTemMais(a.valores.total, b.valores.total) };
}

/** Placar final de cada mês já encerrado em que alguém guardou, do mais recente ao mais antigo. Mês em dupla não tem campeão. */
export function campeoes(marcas: Marca[], ids: [number, number], mesAtual: string, emDupla: { has(mes: string): boolean } = new Set<string>()) {
  const meses = [...new Set(marcas.map((m) => m.dia.slice(0, 7)))].filter((mes) => mes < mesAtual && !emDupla.has(mes));
  return meses
    .sort()
    .reverse()
    .map((mes) => ({ mes, ...calcularPlacar(marcas.filter((m) => m.dia.startsWith(mes)), ids) }));
}

export const nomeDoMes = (mes: string) => {
  const nome = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${mes}-01T00:00:00Z`));
  return nome[0].toUpperCase() + nome.slice(1);
};

/** Hoje em São Paulo, AAAA-MM-DD. */
export const hojeAqui = (agora = new Date()) => new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(agora);
export function mesAnterior(mes: string) {
  const [ano, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, m - 2, 1)).toISOString().slice(0, 7);
}

export type Previsao = { tipo: "cedo" | "parado" | "longe" } | { tipo: "mes"; mes: string };
const DIA = 86_400_000;

/** Em que mês o que falta fica pronto, no ritmo dos últimos 90 dias. Com menos de uma semana ainda é chute. */
export function prever(marcas: Pick<Marca, "valor" | "dia">[], falta: number, hoje: string): Previsao {
  if (marcas.length === 0) return { tipo: "cedo" };
  const diasAtras = (dia: string) => Math.round((Date.parse(hoje) - Date.parse(dia)) / DIA);
  const idade = Math.max(...marcas.map((m) => diasAtras(m.dia))) + 1;
  if (idade < 7) return { tipo: "cedo" };
  const soma = marcas.reduce((a, m) => a + (diasAtras(m.dia) < 90 ? m.valor : 0), 0);
  if (soma === 0) return { tipo: "parado" };
  const dias = Math.ceil(falta / (soma / Math.min(90, idade)));
  if (dias > 3650) return { tipo: "longe" };
  return { tipo: "mes", mes: new Date(Date.parse(hoje) + dias * DIA).toISOString().slice(0, 7) };
}

/** "em agosto", ou "em agosto de 2028" se não for deste ano. */
export function emQueMes(mes: string, hoje: string) {
  const nome = nomeDoMes(mes).toLowerCase();
  return mes === hoje.slice(0, 7) ? "ainda este mês" : `em ${mes.slice(0, 4) === hoje.slice(0, 4) ? nome.split(" ")[0] : nome}`;
}

export function fraseDaPrevisao(p: Previsao, hoje: string, fim: string): string {
  if (p.tipo === "mes") return `Nesse ritmo, ${fim} ${emQueMes(p.mes, hoje)}.`;
  if (p.tipo === "longe") return `Nesse ritmo, ${fim} só daqui a mais de 10 anos.`;
  return p.tipo === "cedo" ? "A previsão aparece depois da primeira semana guardando." : "A previsão volta quando entrar uma bolinha nova.";
}

export const PROVOCACOES = [
  "Sua vez de guardar!",
  "Vem me alcançar!",
  "Já separei o troféu. Pra mim.",
  "Só eu que guardo nessa casa?",
  "Seu lado do pote tá com eco…",
  "Dezinho não dói, amor.",
  "Tá economizando até na bolinha?",
  "Te espero no topo do ranking.",
];
export const PROVOCACOES_POR_DIA = 5;
export const TEXTO_MAXIMO = 80;
export const linhaUnica = (t: string) => t.replace(/\s+/g, " ").trim();

export type Lembrete = { tipo: "dia" | "semana" | "mes"; dia: number | null; hora: number };
export const HORAS = Array.from({ length: 15 }, (_, i) => i + 8);
export const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export function lerLembrete(v: { tipo?: unknown; dia?: unknown; hora?: unknown }): Lembrete | null {
  const { tipo } = v;
  const hora = Number(v.hora);
  const dia = Number(v.dia);
  if (!HORAS.includes(hora)) return null;
  if (tipo === "dia") return { tipo, dia: null, hora };
  if (tipo === "semana" && Number.isInteger(dia) && dia >= 0 && dia <= 6) return { tipo, dia, hora };
  if (tipo === "mes" && Number.isInteger(dia) && dia >= 1 && dia <= 31) return { tipo, dia, hora };
  return null;
}
