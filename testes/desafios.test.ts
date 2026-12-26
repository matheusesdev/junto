import { describe, expect, it } from "vitest";
import { acabouDeCumprir, desafioDe, desafios, PRIMEIRA } from "@/lib/desafios";
import { comparar, paraObjetivo, saldo, situacao } from "@/lib/pote";
import { trofeusDe, type MarcaCompleta } from "@/lib/trofeus";

const m = (dia: string, valor = 10, usuarioId = 1) => ({ dia, valor, usuarioId, meta: 1000 });
const feito = (n: number, marcas: ReturnType<typeof m>[]) => desafioDe(PRIMEIRA + n, marcas).feito;

describe("desafio da semana", () => {
  it("mede cada tipo só com as marcas da semana", () => {
    expect(feito(0, [m("2026-12-20", 5, 1), m("2026-12-20", 5, 2), m("2026-12-21"), m("2026-12-22", 5, 2)])).toBe(1);
    expect(desafioDe(PRIMEIRA, [m("2026-12-27"), m("2026-12-27", 5, 2)]).cumprido).toBe(true); // domingo ainda vale
    expect(feito(1, [m("2026-12-28"), m("2026-12-28"), m("2026-12-30", 5, 2), m("2027-01-04")])).toBe(2);
    expect(feito(3, Array.from({ length: 5 }, () => m("2027-01-11")))).toBe(2); // sozinho não fecha
    expect(feito(4, Array.from({ length: 9 }, () => m("2027-01-18")))).toBe(6);
    expect(feito(5, [m("2027-01-25", 5), m("2027-01-25", 5), m("2027-01-26", 20, 2)])).toBe(2);
    expect(desafioDe(PRIMEIRA + 6, []).chave).toBe("mesmoDia");
    expect(desafioDe(PRIMEIRA - 1, []).chave).toBe("valores");
  });
  it("o valor pedido segue o ritmo e não muda com o que entra na própria semana", () => {
    const alvo = (marcas: ReturnType<typeof m>[]) => desafioDe(PRIMEIRA + 2, marcas).alvo;
    expect(alvo([])).toBe(50);
    expect(alvo([m("2026-12-21", 200), m("2026-12-28", 105)])).toBe(160); // 305 em duas semanas
    expect(alvo([m("2026-12-21", 200), m("2026-12-28", 105), m("2027-01-05", 900)])).toBe(160);
    expect(alvo([m("2026-01-05", 9000), m("2026-12-28", 80)])).toBe(50);
    expect(alvo([m("2026-12-28", 9000)])).toBe(1000);
  });
  it("conta cumpridos e seguidos, sem a semana em andamento quebrar a sequência", () => {
    const jogo = [m("2026-12-26"), m("2026-12-26", 5, 2), m("2026-12-28"), m("2026-12-29"), m("2026-12-30")];
    expect(desafios(jogo, "2027-01-04")).toMatchObject({ seguidos: 2, cumpridos: 2, faltamDias: 6, anterior: { cumprido: true }, atual: { cumprido: false } });
    expect(desafios(jogo, "2027-01-11")).toMatchObject({ seguidos: 0, cumpridos: 2 });
    expect(desafios(jogo, "2026-12-26")).toMatchObject({ seguidos: 1, anterior: null, faltamDias: 1 });
  });
  it("sabe quem fechou, uma vez só", () => {
    const jogo = [m("2026-12-26", 10, 1), m("2026-12-26", 5, 2), m("2026-12-26", 20, 2)];
    expect(acabouDeCumprir(jogo, 2, 25, "2026-12-26")?.cumprido).toBe(true);
    expect(acabouDeCumprir(jogo, 2, 20, "2026-12-26")).toBeNull();
    expect(acabouDeCumprir(jogo.slice(0, 1), 1, 10, "2026-12-26")).toBeNull();
  });
});

describe("o dinheiro do pote", () => {
  const saiu = (valor: number, doObjetivo: boolean, dia = "2026-12-10") => ({ valor, doObjetivo, dia, hora: "10:00" });
  it("gastar no objetivo baixa o pote, não o objetivo", () => {
    const r = [saiu(800, true), saiu(100, false)];
    expect([saldo(2000, r), paraObjetivo(2000, 0, r), paraObjetivo(2000, 1500, r), saldo(500, r)]).toEqual([1100, 1900, 400, 0]);
  });
  it("compara o contado com o esperado, com folga de um real para os centavos", () => {
    const c = (valor: number, esperado: number) => comparar({ valor, esperado }).frase;
    expect([c(100, 100), c(99, 100), c(101, 100), c(98, 100), c(130, 100)]).toEqual(["Bateu certinho", "Bateu certinho", "Bateu certinho", "Faltam R$\u00a02", "Tem R$\u00a030 a mais"]);
  });
  it("a conferência se acerta quando a saída que faltava é anotada", () => {
    const f = (valor: number, esperado: number, agora: number) => situacao({ valor, esperado }, agora).frase;
    expect([f(880, 1000, 880), f(880, 1000, 1000), f(1000, 1000, 1050), f(1200, 1000, 1000)]).toEqual(["Bate certinho", "Faltavam R$\u00a0120", "Bateu certinho", "Tinha R$\u00a0200 a mais"]);
  });
  it("retirada não tira o troféu do objetivo já alcançado, mas conta para o que falta", () => {
    const marca = (dia: string, valor: number): MarcaCompleta => ({ dia, valor, usuarioId: 1, hora: "12:00", numero: 1, meta: 1000, parte: 0.1 });
    const sonho = (marcas: MarcaCompleta[], r: ReturnType<typeof saiu>[]) => trofeusDe(marcas, 1, { valor: 1000, base: 0 }, "2026-12", r).find((t) => t.chave === "sonho")!;
    const cheio = [marca("2026-12-01", 600), marca("2026-12-05", 400)];
    expect(sonho(cheio, [saiu(1000, false)]).quando).toBe("2026-12-05");
    expect(sonho(cheio, [saiu(200, false, "2026-12-03")]).andamento).toBe("80% de 100%");
    expect(sonho(cheio, [saiu(200, true, "2026-12-03")]).ganhou).toBe(true);
    expect(sonho(cheio.slice(0, 1), [saiu(300, false)]).andamento).toBe("30% de 100%");
  });
});
