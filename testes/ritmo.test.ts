import { describe, expect, it } from "vitest";
import { calcularPlacar, campeoes } from "@/lib/regras";
import { comRitmo, planoDe, quantoGuardar, recadoDoPlano, ritmosDeAgora, type Escolha } from "@/lib/ritmo";

const m = (lado: number, valor: number, dia: string, meta = 10000) => ({ lado, valor, dia, hora: "12:00", meta });
const casa = (parte1 = 50, ate = "2027-12-31", desde = "2027-01-02") => ({ valor: 20000, base: 0, parte1, prazo: { ate, desde, de: 0 } });
const por = (o: ReturnType<typeof casa>, marcas: ReturnType<typeof m>[], hoje: string, lado = 1, ritmo: "mes" | "semana" = "mes") => planoDe(o, marcas, [], lado, ritmo, hoje)!;

describe("quanto separar por mês", () => {
  it("R$ 20.000 de janeiro a dezembro, em cada divisão", () => {
    const alvos = (p: number) => [1, 2].map((lado) => por(casa(p), [], "2027-01-05", lado).alvo);
    expect([alvos(50), alvos(40), alvos(30)]).toEqual([[835, 835], [670, 1000], [500, 1170]]);
  });

  it("guardar não muda o alvo do mês, só o que resta", () => {
    expect(por(casa(), [m(1, 300, "2027-01-05")], "2027-01-20")).toMatchObject({ periodo: "Janeiro", alvo: 835, guardou: 300, resta: 535, proximo: { nome: "fevereiro", valor: 835 } });
    expect(por(casa(), [m(1, 835, "2027-01-05")], "2027-01-20").resta).toBe(0);
  });

  it("quem guarda menos ou mais tem os meses seguintes ajustados", () => {
    expect(por(casa(), [m(1, 100, "2027-01-05")], "2027-02-01").alvo).toBe(900);
    expect(por(casa(), [m(1, 4500, "2027-01-05")], "2027-02-01").alvo).toBe(500);
    // Já no próprio mês, a sugestão do seguinte conta o que passou do alvo.
    expect(por(casa(), [m(1, 4500, "2027-01-05")], "2027-01-06")).toMatchObject({ resta: 0, proximo: { valor: 500 } });
  });

  it("meta criada no fim do mês começa no seguinte; data no comecinho do mês não conta com ele", () => {
    expect(por(casa(50, "2027-12-31", "2026-12-28"), [], "2026-12-28")).toMatchObject({ depois: "janeiro", alvo: 835, resta: 0 });
    expect(por(casa(50, "2027-12-31", "2026-12-28"), [], "2027-01-01")).toMatchObject({ depois: null, alvo: 835 });
    expect(por(casa(50, "2027-12-01"), [], "2027-01-05").alvo).toBe(910); // onze meses
  });

  it("no último mês, pede tudo o que falta e não fala do próximo", () => {
    expect(por(casa(), [m(1, 9000, "2027-11-05")], "2027-12-02")).toMatchObject({ alvo: 1000, resta: 1000, proximo: null });
  });

  it("parte completa, meta alcançada, sem data e data vencida", () => {
    expect(por(casa(), [m(1, 10000, "2027-03-05")], "2027-04-01")).toMatchObject({ alvo: 0, resta: 0 });
    expect(por(casa(), [m(1, 10000, "2027-03-05"), m(2, 10000, "2027-03-05")], "2027-04-01")).toBeNull();
    expect(planoDe({ ...casa(), prazo: null }, [], [], 1, "mes", "2027-01-05")).toBeNull();
    expect(por(casa(), [], "2028-01-01")).toBeNull();
  });

  it("o que rendeu alivia os dois", () => {
    const rendeu = [{ valor: -2000, doObjetivo: false, dia: "2027-01-02", hora: "10:00" }];
    expect(planoDe(casa(), [], rendeu, 1, "mes", "2027-01-05")!.alvo).toBe(750);
  });

  it("por semana, conta de segunda a domingo e também não muda enquanto a pessoa guarda", () => {
    const antes = por(casa(), [], "2027-01-11", 1, "semana");
    const depois = por(casa(), [m(1, 100, "2027-01-12")], "2027-01-15", 1, "semana");
    expect(antes.alvo).toBe(200);
    expect(depois).toMatchObject({ periodo: "Esta semana", alvo: 200, resta: 100 });
  });

  it("as frases: mesmo ritmo soma os dois, ritmos diferentes dizem o de cada um", () => {
    const [a, b, s] = [por(casa(), [], "2027-01-11"), por(casa(), [], "2027-01-11", 2), por(casa(), [], "2027-01-11", 2, "semana")];
    expect(quantoGuardar([a, b], ["Ana", "Beto"])?.replace(/\u00a0/g, " ")).toBe("guardem R$ 1.670 por mês");
    expect(quantoGuardar([a, s], ["Ana", "Beto"])?.replace(/\u00a0/g, " ")).toBe("Ana guarda R$ 835 por mês e Beto guarda R$ 200 por semana");
    expect(recadoDoPlano(a)?.replace(/\u00a0/g, " ")).toBe("Janeiro: sua parte é R$ 835.");
  });
});

describe("ranking de quem guarda por mês", () => {
  const escolhas: Escolha[] = [{ lado: 1, desde: "2027-02", ritmo: "mes" }];
  const jogo = [
    m(1, 500, "2026-12-05"), m(1, 500, "2027-01-05"), m(2, 100, "2027-01-04"), m(2, 100, "2027-01-11"),
    m(1, 500, "2027-02-05"), ...["02-01", "02-08", "02-15", "02-22"].map((d) => m(2, 100, `2027-${d}`)),
  ];

  it("troca as semanas seguidas por meses seguidos, contados desde que os dois começaram", () => {
    const p = calcularPlacar(comRitmo(jogo, escolhas).filter((x) => x.dia.startsWith("2027-02")), [1, 2]);
    expect(p.porMes).toBe(true);
    expect(p.disputas.map((d) => [d.chave, d.valores, d.vencedor])).toContainEqual(["semanas", [2, 2], null]);
  });

  it("não mexe nos meses que já tinham passado", () => {
    expect(campeoes(comRitmo(jogo, escolhas), [1, 2], "2027-02")).toEqual(campeoes(jogo, [1, 2], "2027-02"));
    expect(comRitmo(jogo, [{ lado: 1, desde: "2027-02", ritmo: "semana" }])).toBe(jogo);
  });

  it("um mês sem guardar quebra a sequência", () => {
    const com = comRitmo([m(1, 10, "2027-01-05"), m(2, 10, "2027-01-05"), m(2, 10, "2027-02-05"), m(1, 10, "2027-03-05"), m(2, 10, "2027-03-05")], [{ lado: 1, desde: "2027-01", ritmo: "mes" }]);
    expect(calcularPlacar(com.filter((x) => x.dia.startsWith("2027-03")), [1, 2]).disputas[2]).toMatchObject({ valores: [1, 3], vencedor: 2 });
  });

  it("vale a última escolha, e quem está só vê o próprio ritmo dos dois lados", () => {
    expect(ritmosDeAgora([...escolhas, { lado: 1, desde: "2027-03", ritmo: "semana" }])).toEqual(["semana", "semana"]);
    expect(ritmosDeAgora(escolhas)).toEqual(["mes", "semana"]);
    expect(ritmosDeAgora([{ lado: 2, desde: "2027-02", ritmo: "mes" }], [2])).toEqual(["mes", "mes"]);
  });
});
