import type { Marca } from "./regras";

/** Contas do mês em dupla, sem banco, para a tela também usar. */
export type MesEmDupla = { mes: string; meta: number; usuarioId: number };
export const META_DUPLA = [50, 99_999] as const;
/** Até este dia ainda dá para combinar ou mudar o mês corrente. Depois, quem está perdendo poderia fugir da disputa. */
export const ATE_DIA = 5;

export function mesSeguinte(mes: string) {
  const [ano, m] = mes.split("-").map(Number);
  return new Date(Date.UTC(ano, m, 1)).toISOString().slice(0, 7);
}
export const mesesAbertos = (hoje: string) => {
  const mes = hoje.slice(0, 7);
  return Number(hoje.slice(8)) <= ATE_DIA ? [mes, mesSeguinte(mes)] : [mesSeguinte(mes)];
};

export function andamentoDaDupla(marcas: Marca[], { mes, meta }: Pick<MesEmDupla, "mes" | "meta">) {
  const partes: [number, number] = [0, 0];
  for (const m of marcas) if (m.dia.startsWith(mes)) partes[m.usuarioId - 1] += m.valor;
  const juntos = partes[0] + partes[1];
  return { partes, juntos, falta: Math.max(0, meta - juntos), bateu: juntos >= meta };
}

/** Um pouco acima do que os dois guardaram por mês nos últimos três fechados, ou do que já entrou neste. */
export function sugerirMeta(marcas: Marca[], mesAtual: string) {
  const fechados = [...new Set(marcas.map((m) => m.dia.slice(0, 7)))].filter((m) => m < mesAtual).sort().slice(-3);
  const base = fechados.length ? fechados : [mesAtual];
  const media = marcas.reduce((a, m) => a + (base.includes(m.dia.slice(0, 7)) ? m.valor : 0), 0) / base.length;
  return Math.min(20_000, Math.max(100, Math.ceil((media * 1.1) / 50) * 50));
}

/** Quanto falta para o mês acabar, em palavras. */
export function faltaDoMes(hoje: string) {
  const [ano, mes, dia] = hoje.split("-").map(Number);
  const dias = new Date(Date.UTC(ano, mes, 0)).getUTCDate() - dia;
  return dias === 0 ? "acaba hoje" : dias === 1 ? "acaba amanhã" : `faltam ${dias} dias`;
}
