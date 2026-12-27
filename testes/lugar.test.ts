import { describe, expect, it } from "vitest";
import { colocar, rolar, VAO, type Entrada } from "@/lib/lugar";

const telas = [320, 480, 553, 568, 640, 664, 740, 844, 1000], alvos = [30, 44, 96, 270, 350, 380, 900], baloes = [80, 210, 265, 300], onde = [-600, -40, 14, 300, 520, 2400];

describe("lugar do guia", () => {
  it("em qualquer tela, o balão cabe inteiro e não toca na luz", () => {
    for (const tela of telas) for (const altura of alvos) for (const balao of baloes) for (const topo of onde) {
      if (tela - 24 - balao < 84) continue; // aí o balão encolhe antes (useLugar)
      const e: Entrada = { topo: 12, base: tela - 12, balao, folga: 8, alvo: { topo, altura } };
      e.alvo.topo -= rolar(e);
      const { luz: [de, ate], balao: y } = colocar(e);
      const caso = JSON.stringify({ tela, altura, balao, topo });
      expect(de, caso).toBeGreaterThanOrEqual(12);
      expect(ate, caso).toBeGreaterThan(de);
      expect(y - ate, caso).toBeCloseTo(VAO);
      expect(y + balao, caso).toBeLessThanOrEqual(tela - 12 + 0.01);
    }
  });
  it("alvo que cabe aparece inteiro, e depois de rolar não rola de novo", () => {
    const e: Entrada = { topo: 12, base: 652, balao: 250, folga: 8, alvo: { topo: 1500, altura: 200 } };
    e.alvo.topo -= rolar(e);
    expect(colocar(e).luz).toEqual([e.alvo.topo - 8, e.alvo.topo + 208]);
    expect(rolar(e)).toBeCloseTo(0);
  });
  it("alvo alto pode ser arrastado sem sair da luz", () => {
    const e: Entrada = { topo: 12, base: 541, balao: 265, folga: 8, alvo: { topo: 0, altura: 380 } };
    expect(rolar(e)).toBe(0);
    expect(rolar(e, true)).toBe(0 - 20); // ao chegar, o topo dele encosta no começo da luz
    expect(rolar({ ...e, alvo: { topo: 200, altura: 380 } })).toBeGreaterThan(0);
    expect(rolar({ ...e, alvo: { topo: -300, altura: 380 } })).toBeLessThan(0);
  });
  it("no topo da página, onde não dá para rolar, o balão vem logo abaixo", () => {
    const { luz, balao } = colocar({ topo: 12, base: 832, balao: 250, folga: 0, alvo: { topo: 80, altura: 66 } });
    expect(luz).toEqual([80, 146]);
    expect(balao).toBe(146 + VAO);
  });
});
