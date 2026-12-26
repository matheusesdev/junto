import { renderToBuffer } from "@react-pdf/renderer";
import { strFromU8, unzipSync } from "fflate";
import { createElement } from "react";
import { describe, expect, it } from "vitest";
import { montarPlanilha } from "@/lib/planilha";
import { montarRelatorio, type Dados } from "@/lib/relatorio";
import { Relatorio } from "@/pdf/Relatorio";
import { exemplo, vazio } from "./exemplo";

const agora = new Date("2026-12-26T17:00:00Z");
const pdf = async (d: Dados) => (await renderToBuffer(createElement(Relatorio, { dados: montarRelatorio(d, agora), foto: null }) as never)).subarray(0, 5).toString();
const abrir = (d: Dados) => Object.fromEntries(Object.entries(unzipSync(montarPlanilha(montarRelatorio(d, agora), agora))).map(([n, b]) => [n, strFromU8(b)]));

describe("relatório", () => {
  it("todos os recortes somam o mesmo total", () => {
    const r = montarRelatorio(exemplo(14, 300), agora);
    const soma = (l: number[]) => l.reduce((a, v) => a + v, 0);
    expect(r.total).toBeGreaterThan(0);
    for (const partes of [r.pessoas.map((p) => p.total), r.meses.map((m) => m.total), r.semana.flatMap((d) => d.valores), r.valores.map((v) => v.valor * soma(v.quantas))])
      expect(soma(partes)).toBe(r.total);
    expect(r.meses.at(-1)).toMatchObject({ mes: "2026-12", acumulado: r.total, encerrado: false });
  });

  it("um mês sem ninguém guardar continua na linha do tempo", () => {
    const d = { ...vazio, registros: [{ usuarioId: 1, valor: 50, dia: "2026-09-10", hora: "10:00", numero: 1, meta: 500, parte: 0.1 }] };
    expect(montarRelatorio(d, agora).meses.map((m) => m.total)).toEqual([50, 0, 0, 0]);
  });

  it("planilha: gráficos só quando há dados, e nomes não viram fórmula nem quebram o arquivo", () => {
    const graficos = (p: object) => Object.keys(p).filter((n) => n.startsWith("xl/charts/")).length;
    expect(graficos(abrir(vazio))).toBe(0);
    const p = abrir({ ...exemplo(3, 40), nomes: ["=1+1", 'Ana & "Bia" <3\u0007'] });
    expect(graficos(p)).toBe(6);
    expect(p["xl/worksheets/sheet4.xml"]).toContain('t="inlineStr"><is><t>=1+1</t>');
    expect(p["xl/worksheets/sheet4.xml"]).toContain("Ana &amp; &quot;Bia&quot; &lt;3</t>");
    expect(p["xl/worksheets/sheet4.xml"]).not.toContain("<f>1+1</f>");
  });

  it("nomes iguais não somam juntos na planilha", () => {
    expect(abrir({ ...exemplo(3, 40), nomes: ["Alex", "alex"] })["xl/worksheets/sheet2.xml"]).toContain(">alex 2<");
  });

  it("PDF sai com dados, vazio e com emoji no objetivo", async () => {
    expect(await pdf(vazio)).toBe("%PDF-");
    expect(await pdf({ ...exemplo(8, 200), objetivo: { nome: "🏖️", valor: 5000, base: 0, prazo: null } })).toBe("%PDF-");
  });
});
