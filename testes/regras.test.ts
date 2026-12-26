import { describe, expect, it } from "vitest";
import { calcularPlacar, campeoes, ajustarMeta, gerarBolinhas, lerMeta, milhar, validarMeta, type Marca } from "@/lib/regras";

const m = (usuarioId: number, valor: number, dia: string, meta = 1000): Marca => ({ usuarioId, valor, dia, meta });

describe("gerarBolinhas", () => {
  it("soma exatamente qualquer meta válida, só com os valores permitidos", () => {
    for (let meta = 100; meta <= 20000; meta += 5) {
      const b = gerarBolinhas(meta);
      expect(b.reduce((a, v) => a + v, 0)).toBe(meta);
      expect(b.every((v) => [5, 10, 20, 50, 100].includes(v))).toBe(true);
      expect(b.length).toBeLessThanOrEqual(300);
    }
  });
  it("tem todos os valores numa meta comum", () => {
    expect(new Set(gerarBolinhas(3000)).size).toBe(5);
  });
  it("recusa metas inválidas", () => {
    for (const x of [0, 95, 103, 20005, NaN, 100.5]) expect(validarMeta(x)).not.toBeNull();
    expect(validarMeta(3000)).toBeNull();
  });
});

describe("campo da meta", () => {
  it("lê o que foi digitado ou colado e escreve com pontos", () => {
    expect(["20000", "20.000", "R$ 20.000,00", " 1 500 ", "", "abc"].map(lerMeta)).toEqual([20000, 20000, 20000, 1500, null, null]);
    expect([5, 100, 1000, 20000, 123456, 1234567].map(milhar)).toEqual(["5", "100", "1.000", "20.000", "123.456", "1.234.567"]);
  });
  it("sugere sempre uma meta válida", () => {
    expect([0, 3, 1233, 1238, 999999].map(ajustarMeta)).toEqual([100, 100, 1235, 1240, 20000]);
    for (let v = 0; v < 25000; v += 7) expect(validarMeta(ajustarMeta(v))).toBeNull();
  });
});

describe("placar", () => {
  it("separa valor de frequência", () => {
    const p = calcularPlacar([m(1, 100, "2026-12-01"), m(1, 100, "2026-12-01"), m(2, 5, "2026-12-01"), m(2, 5, "2026-12-08")], [1, 2]);
    expect(p.disputas.map((d) => [d.chave, d.valores, d.vencedor])).toEqual([
      ["total", [20, 1], 1], ["dias", [1, 2], 2], ["semanas", [1, 2], 2], ["maiorDia", [20, 0.5], 1],
    ]);
    expect(p.pontos).toEqual([2, 2]);
    expect(p.lider).toBe(1);
  });
  it("compara com a meta de cada um, e não com os reais", () => {
    const p = calcularPlacar([m(1, 100, "2026-12-01", 10000), m(1, 100, "2026-12-01", 10000), m(2, 50, "2026-12-01", 1000)], [1, 2]);
    expect(p.disputas[0]).toEqual({ chave: "total", valores: [2, 5], quantias: [200, 50], vencedor: 2 });
    expect(p.disputas[3]).toMatchObject({ valores: [2, 5], quantias: [200, 50], vencedor: 2 });
    expect(p.lider).toBe(2);
  });
  it("mesma parte da meta empata, em qualquer ordem, e R$ 5 da maior meta não some", () => {
    const p = calcularPlacar([20, 5, 100, 10].map((v) => m(1, v * 2, "2026-12-01", 8000)).concat([10, 100, 5, 20].map((v) => m(2, v, "2026-12-01", 4000))), [1, 2]);
    expect(p.disputas[0].vencedor).toBeNull();
    expect(p.lider).toBeNull();
    expect(calcularPlacar([m(1, 5, "2026-12-01", 20000)], [1, 2]).disputas[0].valores).toEqual([0.03, 0]);
  });
  it("empate total não tem líder, e nada guardado também não", () => {
    expect(calcularPlacar([m(1, 10, "2026-12-01"), m(2, 10, "2026-12-01")], [1, 2]).lider).toBeNull();
    expect(calcularPlacar([], [1, 2]).lider).toBeNull();
  });
  it("sequência de semanas atravessa o ano e quebra com semana vazia", () => {
    const semanas = (dias: string[]) => calcularPlacar(dias.map((d) => m(1, 5, d)), [1, 2]).disputas[2].valores[0];
    expect(semanas(["2026-12-27", "2026-12-28", "2027-01-04"])).toBe(3);
    expect(semanas(["2026-12-01", "2026-12-15", "2026-12-22"])).toBe(2);
  });
  it("campeões só de meses encerrados, do mais recente ao mais antigo", () => {
    const c = campeoes([m(1, 10, "2026-10-02"), m(2, 20, "2026-11-02"), m(1, 90, "2026-12-02")], [1, 2], "2026-12");
    expect(c.map((x) => [x.mes, x.lider])).toEqual([["2026-11", 2], ["2026-10", 1]]);
  });
});
