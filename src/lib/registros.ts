import { mesAnterior } from "./regras";

type Movimento = { id: string | number; lado: number; valor: number; dia: string; hora: string };
export type Linha = { id: string; lado: number; valor: number; dia: string; hora: string; tipo: "guardou" | "rendeu" | "retirou"; motivo: string | null };

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
/** O filtro vem do endereço: o que não fizer sentido é ignorado. */
export const lerFiltro = (f: { mes?: string | string[]; quem?: string | string[] }) => ({
  mes: typeof f.mes === "string" && MES.test(f.mes) ? f.mes : null,
  quem: f.quem === "1" || f.quem === "2" ? Number(f.quem) : null,
});

/** Guardar, render e retirar na mesma linha do tempo, do mais novo ao mais antigo. */
export function linhaDoTempo(marcas: Omit<Movimento, "id">[], saidas: (Movimento & { motivo: string })[], rendeu: Movimento[]): Linha[] {
  return [
    ...marcas.map((m, i) => ({ id: `b${i}`, lado: m.lado, valor: m.valor, dia: m.dia, hora: m.hora, tipo: "guardou" as const, motivo: null })),
    ...rendeu.map((r) => ({ id: `n${r.id}`, lado: r.lado, valor: r.valor, dia: r.dia, hora: r.hora, tipo: "rendeu" as const, motivo: null })),
    ...saidas.map((s) => ({ id: `r${s.id}`, lado: s.lado, valor: s.valor, dia: s.dia, hora: s.hora, tipo: "retirou" as const, motivo: s.motivo })),
  ].reverse().sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? 1 : a.dia + a.hora > b.dia + b.hora ? -1 : 0));
}

/** Quanto cada um guardou por mês, do mais antigo ao atual. Só começa no primeiro mês com dinheiro, e vai até `quantos`. */
export function mesAMes(marcas: { lado: number; valor: number; dia: string }[], mesAtual: string, quantos = 6): { mes: string; valores: [number, number] }[] {
  if (!marcas.length) return [];
  const primeiro = marcas.reduce((a, m) => (m.dia < a ? m.dia : a), marcas[0].dia).slice(0, 7);
  const meses: string[] = [];
  for (let mes = mesAtual; mes >= primeiro && meses.length < quantos; mes = mesAnterior(mes)) meses.unshift(mes);
  return meses.map((mes) => {
    const valores: [number, number] = [0, 0];
    for (const m of marcas) if (m.dia.startsWith(mes)) valores[m.lado - 1] += m.valor;
    return { mes, valores };
  });
}
