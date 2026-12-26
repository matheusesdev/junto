import { describe, expect, it } from "vitest";
import { CHAVES, esconder, trofeusDe, type MarcaCompleta } from "@/lib/trofeus";
import { exemplo } from "./exemplo";

const m = (dia: string, valor = 10, usuarioId = 1, resto: Partial<MarcaCompleta> = {}): MarcaCompleta => ({ dia, valor, usuarioId, hora: "12:00", numero: 1, meta: 1000, parte: 0.1, ...resto });
const de = (marcas: MarcaCompleta[], id = 1, mes = "2026-12", objetivo: { valor: number; base: number } | null = null) =>
  Object.fromEntries(trofeusDe(marcas, id, objetivo, mes).map((t) => [t.chave, t]));
const ganhos = (t: ReturnType<typeof de>) => Object.values(t).filter((x) => x.ganhou).map((x) => x.chave);

describe("troféus", () => {
  it("são 31, com chaves únicas, e ninguém começa com um", () => {
    expect(new Set(CHAVES).size).toBe(31);
    expect(ganhos(de([]))).toEqual([]);
  });
  it("anota o dia em que cada um saiu, e o que falta", () => {
    const t = de([m("2026-12-06"), m("2026-12-07"), m("2026-12-08"), m("2026-12-10", 100, 1, { parte: 0.5 })]);
    expect(ganhos(t)).toEqual(["primeira", "cem", "dias3", "metade"]);
    expect([t.primeira.quando, t.dias3.quando, t.metade.quando]).toEqual(["2026-12-06", "2026-12-08", "2026-12-10"]);
    expect([t.dias7.andamento, t.dias7.falta, t.semanas4.andamento]).toEqual(["3 de 7 dias", "4 dias", "2 de 4 semanas"]);
    expect(t.mil.falta).toBe("R$\u00a0870");
    expect(t.primeira.andamento).toBe("");
  });
  it("dia e semana que falham recomeçam a conta; virada de ano não", () => {
    const t = de([m("2026-12-31"), m("2027-01-01"), m("2027-01-03"), m("2027-01-18"), m("2027-01-18")], 1, "2027-01");
    expect([t.dias3.andamento, t.semanas4.andamento]).toEqual(["2 de 3 dias", "1 de 4 semanas"]);
    expect(de([m("2026-12-31"), m("2027-01-01"), m("2027-01-02")], 1, "2027-01").dias3.ganhou).toBe(true);
  });
  it("mês só vale encerrado e com os dois jogando", () => {
    const jogo = [m("2026-09-01", 100), m("2026-10-01", 100), m("2026-10-01", 10, 2), m("2026-11-02", 100), m("2026-11-02", 100), m("2026-11-03", 5, 2), m("2026-12-01", 50), m("2026-12-02", 5, 2)];
    const t = de(jogo);
    expect(t.vitoria).toMatchObject({ ganhou: true, quando: "2026-11-01" });
    expect([t.tri.andamento, t.goleada.ganhou]).toEqual(["2 de 3 meses", false]);
    expect(de(jogo, 1, "2027-01").tri).toMatchObject({ ganhou: true, quando: "2027-01-01" });
    expect(de(jogo, 2).vitoria.ganhou).toBe(false);
    // quatro a zero: mais dinheiro, mais dias, mais semanas e o maior dia
    expect(de([m("2026-10-01", 100), m("2026-10-08", 100), m("2026-10-01", 5, 2)]).goleada).toMatchObject({ ganhou: true, quando: "2026-11-01" });
  });
  it("os da dupla valem para os dois, e um objetivo antigo conta sem data", () => {
    const jogo = [m("2026-12-01", 50), m("2026-12-01", 50, 2)];
    for (const id of [1, 2]) expect(ganhos(de(jogo, id, "2026-12", { valor: 100, base: 0 }))).toEqual(["primeira", "dupla", "sonho"]);
    expect(de(jogo, 1, "2026-12", { valor: 900, base: 90 }).sonho).toMatchObject({ ganhou: true, quando: null });
    expect(de(jogo, 1, "2026-12", { valor: 400, base: 0 }).sonho.andamento).toBe("25% de 100%");
  });
  it("mês em dupla: troféu no dia em que bate a meta, sem vitória, e sem quebrar o tri", () => {
    const jogo = ["09", "10", "11", "12"].flatMap((mes) => [m(`2026-${mes}-02`, 100), m(`2026-${mes}-03`, 50, 2)]);
    const t = (meta: number, id = 1) => Object.fromEntries(trofeusDe(jogo, id, null, "2027-01", [], new Map([["2026-10", { meta }]])).map((x) => [x.chave, x]));
    expect(t(150).umtime).toMatchObject({ ganhou: true, quando: "2026-10-03" });
    expect(t(150, 2).umtime.ganhou).toBe(true);
    expect(t(151).umtime.ganhou).toBe(false);
    expect(t(150).tri).toMatchObject({ ganhou: true, quando: "2027-01-01" });
  });
  it("um rendimento pode alcançar o objetivo, sem contar como dinheiro guardado", () => {
    const rendeu = [{ valor: -20, doObjetivo: false, dia: "2026-12-05", hora: "10:00" }];
    const t = Object.fromEntries(trofeusDe([m("2026-12-01", 100)], 1, { valor: 120, base: 0 }, "2026-12", rendeu).map((x) => [x.chave, x]));
    expect(t.sonho).toMatchObject({ ganhou: true, quando: "2026-12-05" });
    expect(t.mil.andamento).toBe("R$\u00a0100 de R$\u00a01.000");
  });
  it("secretos: horários e sexta-feira; escondidos até alguém ganhar", () => {
    const h = (dia: string, hora: string) => ganhos(de([m(dia, 5, 1, { hora })])).filter((c) => c !== "primeira");
    expect([h("2026-12-01", "04:59"), h("2026-12-01", "05:00"), h("2026-12-01", "07:00"), h("2026-12-25", "18:00"), h("2026-12-24", "18:00")])
      .toEqual([["coruja"], ["cedo"], [], ["sexta"], []]);
    expect(JSON.stringify(esconder(de([]).coruja))).not.toMatch(/coruja|meia-noite/i);
  });
  it("duas cartelas, e muitos registros em pouco tempo", () => {
    const t = de([m("2026-12-01", 100, 1, { parte: 1 }), m("2026-12-02", 100, 1, { parte: 1, numero: 2 })]);
    expect([t.completa.quando, t.bis.quando]).toEqual(["2026-12-01", "2026-12-02"]);
    const muitos = exemplo(24, 3000).registros, antes = performance.now();
    de(muitos);
    expect(performance.now() - antes).toBeLessThan(200);
  });
});
