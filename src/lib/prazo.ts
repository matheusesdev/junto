import { reais } from "./regras";

/** Data para chegar ao objetivo. `desde` e `de`: quando foi escolhida e quanto já havia. */
export type Prazo = { ate: string; desde: string; de: number };
const DIA = 86_400_000;
const dias = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);
/** De quanto em quanto dá para guardar com as bolinhas. */
const emBolinhas = (v: number) => Math.ceil(v / 5 - 1e-9) * 5;

export const prazoMaximo = (hoje: string) => `${Number(hoje.slice(0, 4)) + 20}-12-31`;
export function prazoValido(ate: string, hoje: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(ate) && !isNaN(Date.parse(ate)) && new Date(ate).toISOString().startsWith(ate) && ate > hoje && ate <= prazoMaximo(hoje);
}

/** `folga`: de quantos em quantos dias o casal guarda. Quem guarda por mês não está atrasado no meio dele.
 * Quanto falta por semana e a distância entre o que há e o que deveria haver hoje, indo num passo igual até a data. */
export function andamentoDoPrazo({ ate, desde, de }: Prazo, valor: number, guardado: number, hoje: string, folgaEmDias = 7) {
  const falta = Math.max(0, valor - guardado);
  if (!falta) return { tipo: "chegou" } as const;
  if (hoje > ate) return { tipo: "passou", falta } as const;
  const semanas = Math.max(1, (dias(hoje, ate) + 1) / 7);
  const porSemana = Math.min(falta, emBolinhas(falta / semanas));
  const parte = Math.min(1, dias(desde, hoje) / Math.max(1, dias(desde, ate)));
  const diferenca = Math.round(guardado - (de + (valor - de) * parte));
  // Menos de um período de diferença ainda é estar no ritmo.
  const folga = (valor - de) / Math.max(1, dias(desde, ate) / folgaEmDias);
  return { tipo: Math.abs(diferenca) < Math.max(5, folga) ? "ritmo" : diferenca > 0 ? "adiantado" : "atrasado", falta, porSemana, diferenca: Math.abs(diferenca), acaba: dias(hoje, ate) < 7 } as const;
}
export type Andamento = ReturnType<typeof andamentoDoPrazo>;

/** "Para chegar em 15/07/2027, guardem R$ 200 por semana." `quanto` troca o fim, para quem guarda por mês (ritmo.ts). */
export function fraseDoPrazo(a: Andamento, ate: string, quanto?: string): string | null {
  const data = ate.split("-").reverse().join("/");
  if (a.tipo === "chegou") return null;
  if (a.tipo === "passou") return `A data era ${data} e faltaram ${reais(a.falta)}. Escolham outra para refazer a conta.`;
  return a.acaba ? `Faltam ${reais(a.falta)} até ${data}.` : `Para chegar em ${data}, ${quanto ?? `guardem ${reais(a.porSemana)} por semana`}.`;
}
export function fraseDoRitmo(a: Andamento): string | null {
  if (a.tipo === "ritmo") return "Vocês estão no ritmo.";
  return a.tipo === "adiantado" ? `Vocês estão ${reais(a.diferenca)} adiantados.` : a.tipo === "atrasado" ? `Vocês estão ${reais(a.diferenca)} atrasados.` : null;
}
