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
