import { describe, expect, it } from "vitest";
import { assuntosDeHoje, primeirosPassos } from "@/lib/hoje";
import { andamentoDoPrazo, fraseDoPrazo, fraseDoRitmo } from "@/lib/prazo";

describe("data do objetivo", () => {
  const p = { ate: "2027-03-11", desde: "2026-12-01", de: 0 }; // 100 dias
  const a = (guardado: number, hoje: string, valor = 1000) => andamentoDoPrazo(p, valor, guardado, hoje);
  it("quem guarda por mês só está atrasado depois de um mês inteiro", () => {
    const o = { ate: "2027-12-31", desde: "2027-01-01", de: 0 };
    expect(andamentoDoPrazo(o, 12000, 0, "2027-01-20").tipo).toBe("atrasado");
    expect(andamentoDoPrazo(o, 12000, 0, "2027-01-20", 31).tipo).toBe("ritmo");
    expect(andamentoDoPrazo(o, 12000, 0, "2027-02-10", 31).tipo).toBe("atrasado");
  });
  it("divide o que falta pelas semanas que restam, em passos de bolinha", () => {
    expect(a(0, "2026-12-01")).toMatchObject({ tipo: "ritmo", porSemana: 70 });
    expect(a(980, "2026-12-01")).toMatchObject({ porSemana: 5 });
    expect(a(998, "2026-12-01")).toMatchObject({ porSemana: 2 });
    expect(a(400, "2027-03-11")).toMatchObject({ porSemana: 600, acaba: true });
  });
  it("adiantado, no ritmo e atrasado, com uma semana de folga", () => {
    expect(a(500, "2027-01-20")).toMatchObject({ tipo: "ritmo", diferenca: 0 });
    expect(a(560, "2027-01-20").tipo).toBe("ritmo");
    expect(a(700, "2027-01-20")).toMatchObject({ tipo: "adiantado", diferenca: 200 });
    expect(a(300, "2027-01-20")).toMatchObject({ tipo: "atrasado", diferenca: 200 });
  });
  it("frases do começo ao fim", () => {
    const f = (x: ReturnType<typeof a>) => (fraseDoPrazo(x, p.ate) ?? "nada").replace(/\u00a0/g, " ");
    expect(f(a(300, "2027-01-20"))).toBe("Para chegar em 11/03/2027, guardem R$ 100 por semana.");
    expect(f(a(300, "2027-03-08"))).toBe("Faltam R$ 700 até 11/03/2027.");
    expect(f(a(300, "2027-03-12"))).toMatch(/^A data era 11\/03\/2027 e faltaram R\$ 700/);
    expect([f(a(1000, "2027-03-12")), fraseDoRitmo(a(300, "2027-03-12"))]).toEqual(["nada", null]);
  });
});

describe("para hoje", () => {
  const nada = { passos: false, dupla: false, retrospectiva: false, conferir: false, desafio: null, dia: 10 };
  it("primeiros passos vêm antes de tudo, e o desafio sobe quando está acabando", () => {
    const tudo = { passos: true, dupla: true, retrospectiva: true, conferir: true, desafio: { cumprido: false, faltamDias: 4 }, dia: 10 };
    expect(assuntosDeHoje(tudo)).toEqual(["passos", "dupla", "desafio", "retrospectiva", "conferir"]);
    expect(assuntosDeHoje({ ...tudo, passos: false, desafio: { cumprido: false, faltamDias: 1 }, dia: 26 }).slice(0, 2)).toEqual(["desafio", "conferir"]);
    expect(assuntosDeHoje({ ...tudo, passos: false, desafio: { cumprido: true, faltamDias: 0 } }).at(-1)).toBe("desafio");
    expect(assuntosDeHoje(nada)).toEqual([]);
  });
  it("sem par chama o par e não pede bilhete; sem objetivo o bilhete leva ao objetivo", () => {
    const d = { bolinha: true, objetivo: false, bilhete: false, avisos: false };
    expect(primeirosPassos(d, null).map((p) => p.chave)).toEqual(["bolinha", "convite", "objetivo", "avisos"]);
    expect(primeirosPassos(d, "Ju")[2]).toMatchObject({ href: "/nos-dois#objetivo", feito: false });
  });
});
