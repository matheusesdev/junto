import { describe, expect, it } from "vitest";
import { andamentoDaDupla, faltaDoMes, mesesAbertos, sugerirMeta } from "@/lib/duplas";
import { escolherBolinhas } from "@/lib/extra";
import { movimentos, paraObjetivo, saldo } from "@/lib/pote";
import { campeoes, gerarBolinhas } from "@/lib/regras";

const b = (...valores: number[]) => valores.map((valor, i) => ({ id: String(i), valor, marcada: false }));
const soma = (l: { valor: number }[]) => l.reduce((a, x) => a + x.valor, 0);
const m = (dia: string, valor: number, usuarioId = 1) => ({ dia, valor, usuarioId, meta: 1000 });

describe("dinheiro extra", () => {
  it("fecha a soma mesmo quando pegar sempre a maior não fecharia", () => {
    const e = escolherBolinhas(b(50, 20, 20, 20, 20, 20), 100);
    expect([soma(e), e.length]).toEqual([100, 5]);
  });
  it("usa menos bolinhas, ignora as marcadas e chega o mais perto que dá", () => {
    expect(escolherBolinhas(b(10, 10, 50, 50, 100), 100).map((x) => x.valor)).toEqual([100]);
    expect(soma(escolherBolinhas([...b(50), { id: "x", valor: 100, marcada: true }], 150))).toBe(50);
    expect(soma(escolherBolinhas(b(100, 20), 97))).toBe(20);
    expect([escolherBolinhas(b(10), 4), escolherBolinhas([], 100), escolherBolinhas(b(10), 0)]).toEqual([[], [], []]);
  });
  it("confere com a força bruta em cartelas pequenas, e é rápido na maior", () => {
    let n = 11;
    const sorte = (k: number) => (n = (n * 16807) % 2147483647) % k;
    for (let t = 0; t < 200; t++) {
      const lista = b(...Array.from({ length: 1 + sorte(9) }, () => [5, 10, 20, 50, 100][sorte(5)])), alvo = 1 + sorte(300);
      let melhor = 0, menos = 0;
      for (let k = 0; k < 1 << lista.length; k++) {
        const e = lista.filter((_, i) => k & (1 << i)), s = soma(e);
        if (s <= alvo && (s > melhor || (s === melhor && e.length < menos))) [melhor, menos] = [s, e.length];
      }
      const e = escolherBolinhas(lista, alvo);
      expect([soma(e), e.length, new Set(e.map((x) => x.id)).size]).toEqual([melhor, menos, menos]);
    }
    const antes = performance.now();
    expect(soma(escolherBolinhas(b(...gerarBolinhas(20000)), 19995))).toBe(19995);
    expect(performance.now() - antes).toBeLessThan(150);
  });
});

describe("mês em dupla", () => {
  it("o mês corrente só muda até o dia 5", () => {
    expect([mesesAbertos("2026-12-05"), mesesAbertos("2026-12-06")]).toEqual([["2026-12", "2027-01"], ["2027-01"]]);
    expect([faltaDoMes("2027-02-28"), faltaDoMes("2027-02-27"), faltaDoMes("2027-01-01")]).toEqual(["acaba hoje", "acaba amanhã", "faltam 30 dias"]);
  });
  it("soma os dois, sugere meta e não tem campeão", () => {
    const jogo = [m("2026-10-01", 100), m("2026-11-01", 200), m("2026-11-09", 100, 2), m("2026-12-01", 999)];
    expect(andamentoDaDupla(jogo, { mes: "2026-11", meta: 350 })).toEqual({ partes: [200, 100], juntos: 300, falta: 50, bateu: false });
    expect([sugerirMeta(jogo, "2026-12"), sugerirMeta([], "2026-12")]).toEqual([250, 100]);
    expect(campeoes(jogo, [1, 2], "2026-12", new Set(["2026-11"])).map((c) => c.mes)).toEqual(["2026-10"]);
  });
});

it("rendimento entra no pote e no objetivo; gasto no objetivo não baixa o objetivo", () => {
  const base = { usuarioId: 1, hora: "10:00", motivo: "x" };
  const mv = movimentos([{ ...base, id: "1", valor: 80, doObjetivo: true, dia: "2026-12-02" }], [{ ...base, id: "1", valor: 30, dia: "2026-12-01" }]);
  expect(mv.map((x) => x.valor)).toEqual([-30, 80]);
  expect([saldo(200, mv), paraObjetivo(200, 50, mv)]).toEqual([150, 180]);
});
