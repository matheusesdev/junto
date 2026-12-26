import type { Dados } from "@/lib/relatorio";
import { VALORES } from "@/lib/regras";

/** Dados inventados e sempre iguais, para conferir a planilha e o PDF. Terminam em 26/12/2026. */
export function exemplo(meses: number, quantos: number): Dados {
  let n = 7;
  const sorte = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const fim = Date.parse("2026-12-26T00:00:00Z") / 86_400_000;
  const registros = Array.from({ length: quantos }, () => {
    const usuarioId = sorte() < 0.55 ? 1 : 2;
    return {
      usuarioId, valor: VALORES[Math.floor(sorte() * 5)], numero: 1, meta: usuarioId === 1 ? 10000 : 8000,
      dia: new Date((fim - Math.floor(sorte() * meses * 30)) * 86_400_000).toISOString().slice(0, 10),
      hora: `${String(8 + Math.floor(sorte() * 14)).padStart(2, "0")}:${String(Math.floor(sorte() * 60)).padStart(2, "0")}`,
    };
  }).sort((a, b) => (a.dia + a.hora < b.dia + b.hora ? -1 : 1));
  const metas = [10000, 8000], soma = [0, 0];
  const completos = registros.map((r) => ({ ...r, parte: (soma[r.usuarioId - 1] += r.valor) / metas[r.usuarioId - 1] }));
  const total = registros.reduce((a, r) => a + r.valor, 0);
  return {
    nomes: ["Rafael", "Juliana"], registros: completos,
    cartelas: [{ usuarioId: 1, numero: 1, meta: 10000 }, { usuarioId: 2, numero: 1, meta: 8000 }],
    objetivo: { nome: "Viagem para a praia", valor: Math.round((total * 1.6) / 100) * 100, base: 0, prazo: { ate: "2027-12-31", desde: "2026-06-01", de: 0 } },
    apostas: new Map([["2026-11", { premio: "paga o jantar" }], ["2026-12", { premio: "lava a louça por uma semana inteira" }]]),
    retiradas: total < 2000 ? [] : [
      { id: "1", usuarioId: 1, valor: 800, motivo: "Passagens", doObjetivo: true, dia: "2026-11-14", hora: "10:20" },
      { id: "2", usuarioId: 2, valor: 150, motivo: "Conserto da geladeira, que parou de gelar no domingo", doObjetivo: false, dia: "2026-12-09", hora: "19:05" },
    ],
    conferencias: total < 2000 ? [] : [
      { usuarioId: 1, valor: total - 920, esperado: total - 800, dia: "2026-11-30" },
      { usuarioId: 2, valor: total - 950, esperado: total - 950, dia: "2026-12-20" },
    ],
    rendimentos: total < 2000 ? [] : [
      { id: "1", usuarioId: 2, valor: 37, dia: "2026-11-30", hora: "09:10" },
      { id: "2", usuarioId: 1, valor: 42, dia: "2026-12-20", hora: "20:45" },
    ],
    emDupla: new Map(meses > 4 ? [["2026-10", { mes: "2026-10", meta: 300 }]] : []),
  };
}
export const vazio: Dados = { nomes: ["Rafael", "Seu par"], registros: [], cartelas: [], objetivo: null, apostas: new Map(), retiradas: [], conferencias: [], rendimentos: [], emDupla: new Map() };
