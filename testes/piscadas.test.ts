import { describe, expect, it } from "vitest";
import { espera } from "@/componentes/piscadas";

describe("piscadas do ninho", () => {
  it("cada filhote pisca mais ou menos no mesmo passo, sejam 3 ou 30 na tela", () => {
    const porFilhote = (n: number) => espera(n, 0.5) * n;
    expect(porFilhote(3)).toBeCloseTo(porFilhote(30));
  });
  it("o intervalo varia com a sorte e nunca vira um pisca-pisca", () => {
    expect(espera(10, 1)).toBeGreaterThan(espera(10, 0) * 3);
    expect(espera(500, 0)).toBe(90);
    expect(Number.isFinite(espera(0, 0.5))).toBe(true);
  });
});
