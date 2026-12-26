import type { Ano } from "@/componentes/retrospectiva/Retrospectiva";
import { objetivoAtual, provocacoesPorAno } from "./jogo";
import { paraObjetivo, type Retirada } from "./pote";
import { anoEmDestaque, montarRetrospectiva } from "./retrospectiva";
import { trofeusDe, type MarcaCompleta } from "./trofeus";

/** Os dados das retrospectivas pedidas. O objetivo só aparece na virada do ano: o andamento guardado é o de agora. */
export async function retrospectivas(anos: string[], hoje: string, marcas: MarcaCompleta[], saidas: Retirada[], temPar: boolean): Promise<Ano[]> {
  if (!anos.length) return [];
  const [objetivo, provocacoes] = await Promise.all([objetivoAtual(), provocacoesPorAno()]);
  const de = (id: number) => trofeusDe(marcas, id, objetivo, hoje.slice(0, 7), saidas);
  const trofeus: Parameters<typeof montarRetrospectiva>[0]["trofeus"] = [de(1), temPar ? de(2) : null];
  const guardado = objetivo && paraObjetivo(marcas.reduce((a, m) => a + m.valor, 0), objetivo.base, saidas);
  return anos.flatMap((ano) => {
    const dados = montarRetrospectiva({ ano, hoje, marcas, provocacoes, trofeus });
    return dados ? [{ dados, objetivo: objetivo && ano === anoEmDestaque(hoje) ? { nome: objetivo.nome, parte: Math.floor(Math.min(1, guardado! / objetivo.valor) * 100), foto: objetivo.foto && `/objetivo/foto?v=${objetivo.foto}` } : null }] : [];
  });
}
