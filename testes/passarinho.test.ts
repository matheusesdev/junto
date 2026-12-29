import { describe, expect, it } from "vitest";
import { passarinho } from "@/lib/passarinho";

/** Um lápis de mentira: guarda o que foi escrito e com que cor. */
function lapis() {
  const escritos: { texto: string; tinta: string; letra: number; x: number }[] = [];
  const tintas = new Set<string>();
  const c = new Proxy({ fillStyle: "", font: "" } as Record<string, unknown>, {
    get: (o, k: string) => k in o ? o[k]
      : k === "measureText" ? () => ({ actualBoundingBoxAscent: 40, actualBoundingBoxDescent: 0 })
      : k === "fillText" ? (texto: string, x: number) => escritos.push({ texto, x, tinta: String(o.fillStyle), letra: Number(/(\d+)px/.exec(String(o.font))![1]) })
      : k === "fill" ? () => tintas.add(String(o.fillStyle))
      : () => {},
    set: (o, k: string, v) => { o[k] = v; return true; },
  });
  return { c: c as unknown as CanvasRenderingContext2D, escritos, tintas };
}

describe("passarinho", () => {
  it("tem o corpo na cor da pessoa, a barriga de papel e o valor escrito uma vez, no meio", () => {
    const { c, escritos, tintas } = lapis();
    passarinho(c, 20, "#a5662a", "#fbfaf7");
    expect(tintas).toContain("#a5662a");
    expect(tintas).toContain("#fbfaf7");
    expect(escritos).toEqual([{ texto: "20", tinta: "#a5662a", letra: 66, x: 0 }]);
  });
  it("encolhe o 100 para caber na barriga", () => {
    const { c, escritos } = lapis();
    passarinho(c, 100, "#1f1c18", "#fbfaf7");
    expect(escritos[0].letra).toBeLessThan(60);
  });
});
