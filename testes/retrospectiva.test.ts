import { describe, expect, it } from "vitest";
import { albuns, chegaramA, ordemDo, type Marco } from "@/lib/marcos";
import { anoEmDestaque, anosComRetrospectiva, montarRetrospectiva } from "@/lib/retrospectiva";
import { trofeusDe } from "@/lib/trofeus";

const m = (dia: string, valor: number, usuarioId = 1) => ({ dia, valor, usuarioId, meta: 1000, hora: "12:00", numero: 1, parte: 0.1 });
const montar = (marcas: ReturnType<typeof m>[], ano = "2026", hoje = "2026-12-26", provocacoes: { ano: string; de: number; quantas: number }[] = []) =>
  montarRetrospectiva({ ano, hoje, marcas, provocacoes, trofeus: [trofeusDe(marcas, 1, null, hoje.slice(0, 7)), trofeusDe(marcas, 2, null, hoje.slice(0, 7))] });

describe("retrospectiva", () => {
  it("abre em 15 de dezembro e fica em destaque até o fim de janeiro", () => {
    const marcas = [m("2025-05-01", 5), m("2026-12-01", 5)];
    expect(anosComRetrospectiva(marcas, "2026-12-14")).toEqual(["2025"]);
    expect(anosComRetrospectiva(marcas, "2026-12-15")).toEqual(["2026", "2025"]);
    expect(["2026-12-14", "2026-12-15", "2027-01-31", "2027-02-01"].map(anoEmDestaque)).toEqual([null, "2026", "2026", null]);
  });
  it("conta só o ano pedido", () => {
    const marcas = [m("2025-12-31", 100), m("2026-01-01", 50), m("2026-01-01", 20, 2), m("2026-11-10", 100, 2), m("2027-01-01", 100)];
    const r = montar(marcas, "2026", "2027-01-05", [{ ano: "2026", de: 2, quantas: 3 }, { ano: "2027", de: 1, quantas: 9 }])!;
    expect(r).toMatchObject({ total: 170, partes: [50, 120], bolinhas: 3, dias: 2, melhorMes: 10, melhorDia: { dia: "2026-11-10", valor: 100 }, provocou: [0, 3], ate: null, duelo: { vitorias: [1, 1], empates: 0 } });
    // Esses vieram em 2025.
    expect(r.tacas[0].map((t) => t.chave)).not.toContain(trofeusDe(marcas, 1, null, "2027-01")[0].chave);
  });
  it("com pouca coisa, deixa de fora o que não daria para dizer", () => {
    expect(montar([])).toBeNull();
    expect(montar([m("2026-12-26", 5)])).toMatchObject({ total: 5, melhorMes: null, diaFavorito: null, duelo: null, provocou: null, ate: "2026-12-26", amostra: [[5, 1]] });
    expect(montar(Array.from({ length: 90 }, () => m("2026-12-20", 10)))!.amostra).toHaveLength(20);
  });
});

describe("caminho do objetivo", () => {
  it("sabe até onde chegaram", () => {
    expect([0, 249, 250, 251, 750, 1002, 5000].map((g) => chegaramA(g, 1001))).toEqual([null, null, null, 25, 50, 100, 100]);
  });
  it("outro objetivo vem sempre depois na comemoração", () => {
    expect(ordemDo(100, 25)).toBeGreaterThan(ordemDo(0, 100));
  });
  it("separa os álbuns por objetivo, do mais novo ao mais antigo", () => {
    const f = (base: number, parte: 25 | 50, objetivo: string): Marco => ({ id: `${base}${parte}`, base, parte, objetivo, usuarioId: 1, foto: "x", frase: "", dia: "2026-12-01" });
    expect(albuns([f(0, 50, "Praia"), f(0, 25, "Praia"), f(900, 25, "Sofá")]).map((a) => [a.objetivo, a.fotos.map((x) => x.parte)])).toEqual([["Sofá", [25]], ["Praia", [25, 50]]]);
  });
});
