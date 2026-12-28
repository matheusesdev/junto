import { describe, expect, it } from "vitest";
import { juntosNaSemana, planoDe, planosDe, recadoDoPlano } from "@/lib/plano";

const m = (lado: number, valor: number, dia: string) => ({ lado, valor, dia, hora: "12:00", meta: 10000 });
// 2027-01-04 é segunda: 52 semanas inteiras até 2028-01-02.
const casa = (parte1 = 50, ate = "2028-01-02", desde = "2027-01-04") => ({ valor: 20800, base: 0, parte1, prazo: { ate, desde, de: 0 } });
const por = (marcas: ReturnType<typeof m>[], hoje: string, lado = 1, o = casa()) => planoDe(o, marcas, [], lado, hoje)!;
const limpo = (s: string | null) => s?.replace(/\u00a0/g, " ");

describe("a parte de cada um na semana", () => {
  it("segue a divisão do casal", () => {
    const alvos = (p: number) => [1, 2].map((lado) => por([], "2027-01-04", lado, casa(p)).alvo);
    expect([alvos(50), alvos(40), alvos(30)]).toEqual([[200, 200], [160, 240], [120, 280]]);
  });
  it("vai de segunda a domingo, e guardar não muda o alvo, só o que resta", () => {
    expect(por([m(1, 50, "2027-01-05")], "2027-01-10")).toEqual({ alvo: 200, guardou: 50, resta: 150, proximo: 200 });
    expect(por([m(1, 200, "2027-01-05")], "2027-01-10").resta).toBe(0);
    expect(por([m(1, 200, "2027-01-05")], "2027-01-11")).toMatchObject({ alvo: 200, guardou: 0 });
  });
  it("quem guarda menos ou mais tem as semanas seguintes ajustadas", () => {
    expect(por([], "2027-01-11").alvo).toBe(205);
    expect(por([m(1, 5300, "2027-01-05")], "2027-01-06")).toMatchObject({ resta: 0, proximo: 100 });
    expect(por([m(1, 5300, "2027-01-05")], "2027-01-11").alvo).toBe(100);
  });
  it("na última semana, pede tudo o que falta e não fala da próxima", () => {
    expect(por([m(1, 10000, "2027-06-01")], "2027-12-28")).toEqual({ alvo: 400, guardou: 0, resta: 400, proximo: null });
  });
  it("parte completa, meta alcançada, sem data e data vencida", () => {
    expect(por([m(1, 10400, "2027-03-05")], "2027-04-01")).toMatchObject({ alvo: 0, resta: 0 });
    expect(por([m(1, 10400, "2027-03-05"), m(2, 10400, "2027-03-05")], "2027-04-01")).toBeNull();
    expect(planoDe({ ...casa(), prazo: null }, [], [], 1, "2027-01-05")).toBeNull();
    expect(por([], "2028-01-03")).toBeNull();
  });
  it("o que rendeu alivia os dois", () => {
    const rendeu = [{ valor: -10400, doObjetivo: false, dia: "2027-01-04", hora: "10:00" }];
    expect(planosDe(casa(), [], rendeu, "2027-01-04").map((p) => p!.alvo)).toEqual([100, 100]);
  });
  it("com rendimento, guardar não muda o alvo nem o que foi prometido para as próximas semanas", () => {
    const rendeu = [{ valor: -3000, doObjetivo: false, dia: "2027-01-03", hora: "10:00" }];
    const plano = (marcas: ReturnType<typeof m>[], hoje = "2027-01-06") => planoDe(casa(20, "2027-03-28"), marcas, rendeu, 1, hoje)!;
    const antes = plano([]);
    for (const marcas of [[m(1, 100, "2027-01-05")], [m(1, antes.alvo, "2027-01-05")], [m(2, 900, "2027-01-05")]])
      expect(plano(marcas)).toMatchObject({ alvo: antes.alvo, proximo: antes.proximo });
    expect(plano([m(1, antes.alvo, "2027-01-05"), m(2, planoDe(casa(20, "2027-03-28"), [], rendeu, 2, "2027-01-06")!.alvo, "2027-01-05")], "2027-01-11").alvo).toBe(antes.proximo);
  });
  it("as frases batem com o cartão", () => {
    expect(juntosNaSemana(planosDe(casa(), [], [], "2027-01-04"))).toBe(400);
    expect(juntosNaSemana(planosDe(null, [], [], "2027-01-04"))).toBeUndefined();
    expect(limpo(recadoDoPlano(por([], "2027-01-04")))).toBe("Sua parte desta semana é R$ 200.");
    expect(limpo(recadoDoPlano(por([m(1, 50, "2027-01-05")], "2027-01-06")))).toBe("Faltam R$ 150 da sua parte desta semana.");
    expect(recadoDoPlano(por([m(1, 200, "2027-01-05")], "2027-01-06"))).toBeNull();
  });
});
