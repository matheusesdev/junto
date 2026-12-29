import { existsSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { aberturaEm, CENAS, festaEm, fundoEm, poseEm, TELAS, telaEm, VENCEDOR, type Aparelho } from "@/lib/palco";

const APARELHOS: Aparelho[] = ["cel", "note", "tab", "taca"];
const claridade = (cor: string) => {
  const [r, g, b] = cor.match(/\d+/g)!.map((v) => { const c = Number(v) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("palco da apresentação", () => {
  test("a rolagem move os aparelhos sem saltos, em pé e deitado", () => {
    for (const emPe of [true, false]) for (const quem of APARELHOS) {
      let antes = poseEm(quem, -1, emPe);
      for (let p = -1; p <= CENAS - 1; p += 0.01) {
        const agora = poseEm(quem, p, emPe);
        agora.forEach((v, k) => expect(Math.abs(v - antes[k]), `${quem} em ${p.toFixed(2)}`).toBeLessThan(0.3));
        antes = agora;
      }
    }
  });

  test("nas cenas a tela do celular está sempre virada para quem lê", () => {
    for (const emPe of [true, false]) for (let i = 0; i < CENAS; i++) expect(Math.cos(poseEm("cel", i, emPe)[4])).toBeGreaterThan(0.6);
  });

  test("rolar além das pontas não quebra nada", () => {
    expect(poseEm("cel", -9, true)).toEqual(poseEm("cel", -1, true));
    expect(poseEm("cel", 99, false)).toEqual(poseEm("cel", CENAS - 1, false));
    expect(telaEm(99).para).toBe("rank");
    expect(fundoEm(-9)).toBe(fundoEm(0));
  });

  test("o notebook chega fechado e se abre antes da cena dele", () => {
    expect(aberturaEm(4.2)).toBe(0);
    expect(aberturaEm(5)).toBe(1);
  });

  test("a taça e a festa só aparecem na cena do vencedor", () => {
    expect(telaEm(VENCEDOR).para).toBe("rank");
    for (let i = 0; i < CENAS; i++) expect(festaEm(i)).toBe(i === VENCEDOR ? 1 : 0);
  });

  test("toda tela mostrada tem imagem, e cada cena mostra a sua", () => {
    for (const t of [...TELAS, "pc", "tablet"]) expect(existsSync(`public/conheca/tela-${t}.webp`), t).toBe(true);
    for (let i = 0; i < CENAS; i++) { const { de, para, quanto } = telaEm(i); expect(quanto === 0 ? de : para).toBe(["inicio", "cartela", "pote", "provocar", "rank", "rank", "rank"][i]); }
  });

  test("o texto claro se lê sobre qualquer cor do fundo", () => {
    const texto = claridade("rgb(255 246 234)");
    for (let p = 0; p <= CENAS - 1; p += 0.05) expect((texto + 0.05) / (claridade(fundoEm(p)) + 0.05), String(p)).toBeGreaterThan(4.5);
  });
});
