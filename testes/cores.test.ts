import { describe, expect, it } from "vitest";
import { acentoDe, corDe, estiloDasCores, LISTA, tons } from "@/lib/cores";

const luz = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((x) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a: string, b: string) => { const [x, y] = [luz(a), luz(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const TEXTOS = { claro: ["#1f1c18", "#6f685e"], escuro: ["#f1eee8", "#9a958c"] };

describe("cores", () => {
  for (const { chave, nome } of LISTA) for (const tema of ["claro", "escuro"] as const)
    it(`${nome} no ${tema}: tudo dá para ler`, () => {
      const t = tons(chave, tema);
      for (const cor of Object.values(t)) expect(cor).toMatch(/^#[0-9a-f]{6}$/);
      for (const fundo of [t.fundo, t.papel, t["papel-2"], t["acento-suave"]]) expect(contraste(t.acento, fundo)).toBeGreaterThanOrEqual(4.5);
      for (const fundo of [t.fundo, t.papel, t["papel-2"]]) for (const texto of TEXTOS[tema]) expect(contraste(texto, fundo)).toBeGreaterThanOrEqual(4.4);
    });
  it("nenhuma cor da lista repete a de quem não escolheu", () => {
    for (const tema of ["claro", "escuro"] as const) {
      const todas = [acentoDe(null, 1, tema), acentoDe(null, 2, tema), ...LISTA.map((c) => acentoDe(c.chave, 1, tema))];
      expect(new Set(todas).size).toBe(todas.length);
    }
  });
  it("sem escolha não há estilo; com escolha do par, só as bolinhas dele mudam", () => {
    expect(estiloDasCores([null, null], null)).toBe("");
    const e = estiloDasCores([null, "rosa"], null);
    expect(e).toContain(`--cor2:${tons("rosa", "claro").acento}`);
    expect(e).toContain("--cor1:#a5662a");
    expect(e).not.toContain("--ct-");
    expect(estiloDasCores([null, "rosa"], "rosa")).toContain(`--ct-acento:${tons("rosa", "claro").acento}`);
  });
  it("nome desconhecido, ou com código, vale como a cor de sempre", () => {
    expect([corDe("dourado"), corDe("}</style>"), corDe("constructor"), corDe(null), corDe("azul")]).toEqual([null, null, null, null, "azul"]);
  });
});
