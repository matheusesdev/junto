export const VALORES = [5, 10, 20, 50, 100] as const;
export const META_MINIMA = 100;
export const META_MAXIMA = 20000;

/** Devolve a mensagem de erro, ou null se a meta serve. */
export function validarMeta(meta: number): string | null {
  if (!Number.isInteger(meta)) return "Digite a meta em reais, sem centavos.";
  if (meta < META_MINIMA || meta > META_MAXIMA)
    return `Escolha uma meta entre ${reais(META_MINIMA)} e ${reais(META_MAXIMA)}.`;
  if (meta % 5 !== 0) return "A meta precisa terminar em 0 ou 5.";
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
export type Marca = { usuarioId: number; valor: number; dia: string };
export type ChaveDisputa = "total" | "dias" | "semanas" | "maiorDia";
export type Disputa = { chave: ChaveDisputa; valores: [number, number]; vencedor: number | null };
export type Placar = { disputas: Disputa[]; pontos: [number, number]; lider: number | null };

// 1970-01-05 foi segunda-feira (dia 4 da época): semanas vão de segunda a domingo.
const semanaDe = (dia: string) => Math.floor((Date.parse(`${dia}T00:00:00Z`) / 86_400_000 - 4) / 7);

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

function numerosDe(marcas: Marca[], usuarioId: number): Record<ChaveDisputa, number> {
  const porDia = new Map<string, number>();
  for (const m of marcas)
    if (m.usuarioId === usuarioId) porDia.set(m.dia, (porDia.get(m.dia) ?? 0) + m.valor);
  const somas = [...porDia.values()];
  return {
    total: somas.reduce((a, v) => a + v, 0),
    dias: porDia.size,
    semanas: maiorSequencia([...porDia.keys()]),
    maiorDia: Math.max(0, ...somas),
  };
}

export function calcularPlacar(marcas: Marca[], ids: [number, number]): Placar {
  const a = numerosDe(marcas, ids[0]);
  const b = numerosDe(marcas, ids[1]);
  const quemTemMais = (x: number, y: number) => (x === y ? null : x > y ? ids[0] : ids[1]);
  const disputas = (["total", "dias", "semanas", "maiorDia"] as const).map((chave) => ({
    chave,
    valores: [a[chave], b[chave]] as [number, number],
    vencedor: quemTemMais(a[chave], b[chave]),
  }));
  const pontos = ids.map((id) => disputas.filter((d) => d.vencedor === id).length) as [number, number];
  return { disputas, pontos, lider: quemTemMais(pontos[0], pontos[1]) ?? quemTemMais(a.total, b.total) };
}

/** Placar final de cada mês já encerrado em que alguém guardou, do mais recente ao mais antigo. */
export function campeoes(marcas: Marca[], ids: [number, number], mesAtual: string) {
  const meses = [...new Set(marcas.map((m) => m.dia.slice(0, 7)))].filter((mes) => mes < mesAtual);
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

export type Conquista = { chave: string; nome: string; como: string; ganhou: boolean };
/** `melhorCartela` é a maior parte já completa de uma cartela da pessoa, de 0 a 1. */
export function conquistasDe(marcas: Marca[], usuarioId: number, melhorCartela: number): Conquista[] {
  const n = numerosDe(marcas, usuarioId);
  const cem = marcas.some((m) => m.usuarioId === usuarioId && m.valor === 100);
  return [
    { chave: "primeira", nome: "Primeira bolinha", como: "Marcar uma bolinha", ganhou: n.dias > 0 },
    { chave: "cem", nome: "Nota de cem", como: "Marcar uma bolinha de 100", ganhou: cem },
    { chave: "dia", nome: "Dia de rei", como: `Guardar ${reais(200)} num dia só`, ganhou: n.maiorDia >= 200 },
    { chave: "semanas4", nome: "Pegou o ritmo", como: "Guardar 4 semanas seguidas", ganhou: n.semanas >= 4 },
    { chave: "metade", nome: "Meio caminho", como: "Chegar à metade da cartela", ganhou: melhorCartela >= 0.5 },
    { chave: "mil", nome: "Clube do mil", como: `Juntar ${reais(1000)}`, ganhou: n.total >= 1000 },
    { chave: "semanas12", nome: "Não larga mais", como: "Guardar 12 semanas seguidas", ganhou: n.semanas >= 12 },
    { chave: "completa", nome: "Cartela cheia", como: "Completar uma cartela", ganhou: melhorCartela >= 1 },
  ];
}

export const PROVOCACOES = [
  "Ain, bota!",
  "Vem me pegar!",
  "Já separei o troféu. Pra mim.",
  "Só eu que guardo nessa casa?",
  "Seu lado do pote tá com eco…",
  "Dezinho não dói, amor.",
  "Tá economizando até na bolinha?",
  "Te espero no topo do ranking.",
];
export const PROVOCACOES_POR_DIA = 5;
export const TEXTO_MAXIMO = 80;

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
