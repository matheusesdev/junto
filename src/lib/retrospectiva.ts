import { campeoes, semanaDe, type Marca } from "./regras";
import { NIVEIS, type Trofeu } from "./trofeus";

/** A partir deste dia a retrospectiva do ano corrente já pode ser vista. */
const ABRE = "12-15";
export const anosComRetrospectiva = (marcas: Pick<Marca, "dia">[], hoje: string) =>
  [...new Set(marcas.map((m) => m.dia.slice(0, 4)))].filter((a) => a < hoje.slice(0, 4) || (a === hoje.slice(0, 4) && hoje.slice(5) >= ABRE)).sort().reverse();
/** O ano em destaque na tela inicial, de 15 de dezembro ao fim de janeiro. */
export const anoEmDestaque = (hoje: string) => (hoje.slice(5) >= ABRE ? hoje.slice(0, 4) : hoje.slice(5, 7) === "01" ? String(Number(hoje.slice(0, 4)) - 1) : null);

type Entrada = {
  ano: string;
  hoje: string;
  marcas: Marca[];
  provocacoes: { ano: string; de: number; quantas: number }[];
  trofeus: [Trofeu[], Trofeu[] | null];
  emDupla?: { has(mes: string): boolean };
};
export type Retrospectiva = NonNullable<ReturnType<typeof montarRetrospectiva>>;

/** Só o que aconteceu no ano. Null se ninguém guardou nada. */
export function montarRetrospectiva({ ano, hoje, marcas, provocacoes, trofeus, emDupla }: Entrada) {
  const doAno = marcas.filter((m) => m.dia.startsWith(ano));
  if (!doAno.length) return null;
  const partes: [number, number] = [0, 0];
  const meses = Array.from({ length: 12 }, () => 0);
  const porDia = new Map<string, number>();
  const porSemana = Array.from({ length: 7 }, () => 0);
  for (const m of doAno) {
    partes[m.usuarioId - 1] += m.valor;
    meses[Number(m.dia.slice(5, 7)) - 1] += m.valor;
    porDia.set(m.dia, (porDia.get(m.dia) ?? 0) + m.valor);
    porSemana[new Date(`${m.dia}T00:00:00Z`).getUTCDay()]++;
  }
  const maior = (l: number[]) => l.indexOf(Math.max(...l));
  const melhorDia = [...porDia].reduce((a, d) => (d[1] > a[1] ? d : a));
  const semanas = new Set([...porDia.keys()].map(semanaDe)).size;

  const fechados = campeoes(doAno, [1, 2], hoje.slice(0, 7), emDupla);
  const duelo = { vitorias: [1, 2].map((id) => fechados.filter((c) => c.lider === id).length) as [number, number], empates: fechados.filter((c) => !c.lider).length };
  const provocou = [1, 2].map((id) => provocacoes.find((p) => p.ano === ano && p.de === id)?.quantas ?? 0) as [number, number];
  // Os melhores primeiro, para as taças que aparecem.
  const tacas = trofeus.map((l) => (l ?? []).filter((t) => t.ganhou && t.quando?.startsWith(ano)).sort((a, b) => NIVEIS.indexOf(b.nivel) - NIVEIS.indexOf(a.nivel)).map(({ chave, nome, nivel }) => ({ chave, nome, nivel })));

  const mostra = Math.min(20, doAno.length);

  return {
    ano, partes, meses,
    /** O ano ainda está correndo: os números podem crescer. */
    ate: ano === hoje.slice(0, 4) && hoje.slice(5) < "12-31" ? hoje : null,
    total: partes[0] + partes[1],
    bolinhas: doAno.length,
    dias: porDia.size,
    semanas,
    melhorMes: meses.filter(Boolean).length > 1 ? maior(meses) : null,
    melhorDia: { dia: melhorDia[0], valor: melhorDia[1] },
    /** 0 é domingo. Só vale como costume depois de algumas bolinhas. */
    diaFavorito: porDia.size >= 5 ? maior(porSemana) : null,
    duelo: fechados.length ? duelo : null,
    provocou: provocou[0] + provocou[1] ? provocou : null,
    tacas: tacas as [(typeof tacas)[0], (typeof tacas)[0]],
    /** Uma amostra das bolinhas, para o desenho final: valor e de quem. */
    amostra: Array.from({ length: mostra }, (_, i) => doAno[Math.floor((i * doAno.length) / mostra)]).map((m) => [m.valor, m.usuarioId] as const),
  };
}
