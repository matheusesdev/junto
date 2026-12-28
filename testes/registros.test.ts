import { describe, expect, it } from "vitest";
import { lerFiltro, linhaDoTempo, mesAMes } from "@/lib/registros";

const m = (lado: number, valor: number, dia: string, hora = "10:00") => ({ lado, valor, dia, hora });

describe("registros do computador", () => {
  it("mistura guardar, render e retirar, do mais novo ao mais antigo", () => {
    const l = linhaDoTempo([m(1, 5, "2026-12-01"), m(2, 10, "2026-12-03"), m(2, 20, "2026-12-03")], [{ id: 1, motivo: "Hotel", ...m(1, 50, "2026-12-02") }], [{ id: 1, ...m(2, 8, "2026-12-03", "11:00") }]);
    expect(l.map((x) => [x.tipo, x.valor])).toEqual([["rendeu", 8], ["guardou", 20], ["guardou", 10], ["retirou", 50], ["guardou", 5]]);
    expect(new Set(l.map((x) => x.id)).size).toBe(5);
  });
  it("mostra os meses seguidos, com zero em mês parado, só a partir do primeiro", () => {
    expect(mesAMes([m(1, 5, "2026-10-01"), m(2, 10, "2026-12-03"), m(1, 7, "2026-12-04")], "2026-12")).toEqual([
      { mes: "2026-10", valores: [5, 0] }, { mes: "2026-11", valores: [0, 0] }, { mes: "2026-12", valores: [7, 10] },
    ]);
    expect(mesAMes([m(1, 5, "2025-01-01")], "2026-02").map((x) => x.mes)).toEqual(["2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02"]);
    expect(mesAMes([], "2026-12")).toEqual([]);
  });
  it("ignora filtro inventado no endereço", () => {
    expect(lerFiltro({ mes: "2026-12", quem: "2" })).toEqual({ mes: "2026-12", quem: 2 });
    expect(lerFiltro({ mes: "2026-13", quem: "3" })).toEqual({ mes: null, quem: null });
    expect(lerFiltro({ mes: ["2026-12"], quem: ["1"] })).toEqual({ mes: null, quem: null });
  });
});
