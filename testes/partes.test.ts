import { describe, expect, it } from "vitest";
import { cartelaSugerida, deQuemE, emReais, faltaNaParte, minhaParte, parteValida } from "@/lib/partes";

describe("divisão da meta do casal", () => {
  it("as duas partes somam sempre o valor inteiro", () => {
    expect([emReais(40000, 30), emReais(40000, 50), emReais(1005, 35)]).toEqual([[12000, 28000], [20000, 20000], [352, 653]]);
    for (let p = 10; p <= 90; p += 5) for (const v of [100, 105, 995, 999999]) expect(emReais(v, p).reduce((a, b) => a + b)).toBe(v);
  });
  it("de 5 em 5, entre 10 e 90", () => {
    expect([10, 50, 90].every(parteValida)).toBe(true);
    expect([0, 5, 95, 100, 33, 50.5, NaN].some(parteValida)).toBe(false);
    expect([minhaParte(30, 1), minhaParte(30, 2)]).toEqual([30, 70]);
  });
  it("conta para a meta de agora só o dinheiro mais novo, e o que rendeu fica à parte", () => {
    const m = (lado: number, valor: number, dia: string) => ({ lado, valor, dia, hora: "10:00:00" });
    const marcas = [m(1, 100, "2026-01-01"), m(2, 50, "2026-01-02"), m(1, 20, "2026-01-04")];
    const rendeu = [{ valor: -10, doObjetivo: false, dia: "2026-01-03", hora: "10:00:00" }];
    expect(deQuemE(marcas, rendeu, 180)).toEqual({ partes: [120, 50], rendeu: 10 });
    expect(deQuemE(marcas, rendeu, 60)).toEqual({ partes: [20, 30], rendeu: 10 }); // o resto era da meta anterior
    expect(deQuemE(marcas, rendeu, 0)).toEqual({ partes: [0, 0], rendeu: 0 });
  });
  it("meta de 2.000 meio a meio: a parte é 1.000 e diminui com o que a pessoa guarda", () => {
    const praia = { valor: 2000, base: 0, parte1: 50 }, guardou = (lado: number, valor: number) => ({ lado, valor, dia: "2026-12-28", hora: "10:00" });
    expect(faltaNaParte(praia, [], [], 1)).toBe(1000);
    expect(faltaNaParte(praia, [guardou(1, 300), guardou(2, 50)], [], 1)).toBe(700);
    expect(faltaNaParte(praia, [guardou(1, 1200)], [], 1)).toBe(0);
    expect(faltaNaParte({ ...praia, base: 300 }, [guardou(1, 300)], [], 1)).toBe(1000); // o dos objetivos anteriores não conta
  });
  it("sugere a cartela que cobre o que falta, em até R$ 20.000", () => {
    expect([12000, 28000, 1, 351, 0, -5].map(cartelaSugerida)).toEqual([12000, 20000, 100, 355, null, null]);
  });
});
