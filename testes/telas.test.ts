import { describe, expect, it } from "vitest";
import { foiLonge, ORDEM, vizinha } from "@/lib/telas";

describe("deslizar entre telas", () => {
  it("para a esquerda segue o menu, e para a direita volta", () => {
    const abas = ["/", "/nos-dois", "/ranking", "/trofeus"];
    abas.forEach((aba, i) => {
      expect(vizinha(aba, -1)).toBe(abas[i + 1] ?? null);
      expect(vizinha(aba, 1)).toBe(abas[i - 1] ?? null);
    });
  });
  it("as telas de dentro voltam para a aba delas", () => {
    expect(vizinha("/minha-meta", 1)).toBe("/");
    expect(vizinha("/nos-dois/cartela", 1)).toBe("/nos-dois");
  });
  it("a entrada da tela acompanha o lado do deslize", () => {
    for (const tela of ORDEM) {
      const antes = vizinha(tela, 1), depois = vizinha(tela, -1);
      if (antes) expect(ORDEM.indexOf(antes)).toBeLessThan(ORDEM.indexOf(tela));
      if (depois) expect(ORDEM.indexOf(depois)).toBeGreaterThan(ORDEM.indexOf(tela));
    }
  });
  it("tela desconhecida não leva a lugar nenhum", () => expect(vizinha("/apagar-conta", -1)).toBeNull());
  it("esbarrão não troca de tela; deslize longo ou rápido troca", () => {
    expect(foiLonge(30, 2, 390)).toBe(false);
    expect(foiLonge(60, 0.1, 390)).toBe(false);
    expect(foiLonge(100, 0, 390)).toBe(true);
    expect(foiLonge(-50, -0.8, 390)).toBe(true);
    expect(foiLonge(50, -0.8, 390)).toBe(false); // foi e voltou: desistiu
  });
});
