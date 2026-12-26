import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { banco } from "@/lib/banco";
import { abrirSessao, autenticar, criarConta, criarRecuperacao, temRecuperacao, trocarSenha, usuarioDaSessao } from "@/lib/contas";
import { cartelaAtual, criarCartela, definirMarca, historico, todasAsMarcas, versao } from "@/lib/cartelas";
import * as j from "@/lib/jogo";
import { emQueMes, lerLembrete, mesAnterior, prever } from "@/lib/regras";

const url = process.env.DATABASE_URL_TESTE ?? "";
const conta = (login: string) => criarConta({ nome: login, login, senha: "senha-boa-1", codigo: "convite" });
const jpeg = Buffer.from("ffd8ffe000", "hex");

describe.skipIf(!/_teste$/.test(url))("jogo no banco", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.CODIGO_CONVITE = "convite";
    for (const f of ["001_inicial", "002_avisos", "003_jogo", "004_trofeus", "003_jogo", "004_trofeus"]) await banco().query(await readFile(`sql/${f}.sql`, "utf8"));
  });
  beforeEach(async () => {
    await banco().query("truncate usuarios, sessoes, cartelas, bolinhas, objetivo restart identity cascade");
    await conta("ana");
    await conta("beto");
  });
  afterAll(() => banco().end());
  const encher = async (id: number, meta: number) => {
    await criarCartela(id, meta);
    for (const b of (await cartelaAtual(id))!.bolinhas) await definirMarca(id, b.id, true);
  };

  it("objetivo: valida, mantém a foto e só recomeça depois de alcançado", async () => {
    const base = { nome: " Praia ", valor: 100, novo: false };
    expect((await j.definirObjetivo({ ...base, nome: " " })).ok).toBe(false);
    expect((await j.definirObjetivo({ ...base, valor: 99 })).ok).toBe(false);
    expect((await j.definirObjetivo({ ...base, valor: NaN })).ok).toBe(false);
    expect((await j.definirObjetivo({ ...base, foto: Buffer.from("<svg>") })).ok).toBe(false);
    expect((await j.definirObjetivo({ ...base, foto: jpeg })).ok).toBe(true);
    await j.definirObjetivo({ nome: "Serra", valor: 200, novo: true }); // ainda não alcançado: só edita
    const o = (await j.objetivoAtual())!;
    expect(o).toMatchObject({ nome: "Serra", valor: 200, base: 0 });
    expect(await j.fotoDoObjetivo()).toEqual(jpeg);
    await encher(1, 200);
    await j.definirObjetivo({ nome: "Sofá", valor: 500, novo: true });
    expect(await j.objetivoAtual()).toEqual({ nome: "Sofá", valor: 500, base: 200, foto: null });
  });
  it("aposta: uma por mês, sem repetir aviso, e limpa o texto", async () => {
    expect(await j.apostar({ id: 1, nome: "ana" }, "Quem perder  paga o jantar.")).toEqual({ ok: true, valor: { mudou: true, premio: "paga o jantar" } });
    expect(await j.apostar({ id: 2, nome: "beto" }, "paga o jantar")).toMatchObject({ valor: { mudou: false } });
    expect((await j.apostar({ id: 1, nome: "ana" }, "x".repeat(81))).ok).toBe(false);
    const a = [...(await j.apostas()).values()];
    expect(a).toHaveLength(1);
    expect(a[0].usuarioId).toBe(1);
  });
  it("provocação: cinco por dia mesmo com toques juntos, e só quem recebeu marca como vista", async () => {
    const antes = await versao();
    const r = await Promise.all(Array.from({ length: 8 }, (_, i) => j.provocar({ id: 1 }, `oi ${i}`)));
    expect(r.filter((x) => x.ok)).toHaveLength(5);
    expect(await versao()).not.toBe(antes);
    const [p] = await j.naoVistas(2);
    expect(await j.naoVistas(1)).toEqual([]);
    await j.verProvocacao(1, p.id);
    expect(await j.naoVistas(2)).toHaveLength(5);
    await j.verProvocacao(2, p.id);
    expect(await j.naoVistas(2)).toHaveLength(4);
    expect((await j.minhasProvocacoes(1)).restam).toBe(0);
    await banco().query("update provocacoes set criada_em = now() - interval '1 day'");
    expect((await j.minhasProvocacoes(1)).restam).toBe(5);
  });
  it("resultado do mês aparece uma vez para cada um, se os dois já jogavam", async () => {
    const mes = "2026-10";
    expect(await j.faltaVerMes(1, mes)).toBe(false);
    await banco().query("update usuarios set criado_em = '2026-10-05'");
    expect(await j.faltaVerMes(1, mes)).toBe(true);
    await j.verMes(1, mes);
    await j.verMes(1, "2999-01"); // mês que ainda não acabou
    expect(await j.faltaVerMes(1, mes)).toBe(false);
    expect(await j.faltaVerMes(1, "2026-11")).toBe(true);
    expect(await j.faltaVerMes(2, mes)).toBe(true);
  });
  it("lembrete: na hora, uma vez, e não para quem já guardou", async () => {
    const as = (t: string) => j.lembretesDaHora(new Date(`${t}-03:00`)).then((r) => r.map((u) => u.id));
    await banco().query("insert into lembretes values (1, 'mes', 31, 19), (2, 'semana', 1, 9)");
    expect(await as("2027-02-28T18:59:00")).toEqual([]);
    expect(await as("2027-02-27T19:05:00")).toEqual([]);
    expect((await Promise.all([as("2027-02-28T19:05:00"), as("2027-02-28T19:05:00")])).flat()).toEqual([1]);
    expect(await as("2027-03-01T09:10:00")).toEqual([2]); // segunda-feira
    expect(await as("2027-03-01T10:10:00")).toEqual([]);
    expect(await as("2027-03-31T23:30:00")).toEqual([]); // tarde demais: não acorda ninguém
    await criarCartela(2, 100);
    await banco().query("update bolinhas set marcada_em = '2027-03-08T01:00:00-03:00' where posicao = 1");
    expect(await as("2027-03-08T09:10:00")).toEqual([]);
    for (const l of [{ tipo: "semana", dia: 5, hora: 9 }, { tipo: "dia", dia: null, hora: 22 }] as const) {
      await j.definirLembrete(1, l);
      expect(await j.lembreteDe(1)).toEqual(l);
    }
    await j.definirLembrete(1, null);
    expect(await j.lembreteDe(1)).toBeNull();
  });
  it("código de recuperação: pede a senha, serve uma vez e fecha as sessões", async () => {
    expect((await criarRecuperacao(1, "errada")).ok).toBe(false);
    const velho = await criarRecuperacao(1, "senha-boa-1");
    const novo = await criarRecuperacao(1, "senha-boa-1");
    if (!velho.ok || !novo.ok) throw new Error();
    const { token } = await abrirSessao(1);
    const troca = (codigo: string, login = "ana") => trocarSenha({ login, codigo, senha: "outra-senha" });
    expect((await troca(velho.valor)).ok).toBe(false);
    expect((await troca(novo.valor, "beto")).ok).toBe(false);
    expect((await troca("", "beto")).ok).toBe(false);
    expect((await troca(` ${novo.valor.toLowerCase().replaceAll("-", " ")} `, "Ana")).ok).toBe(true);
    expect((await troca(novo.valor)).ok).toBe(false);
    expect(await usuarioDaSessao(token)).toBeNull();
    expect(await temRecuperacao(1)).toBe(false);
    expect((await autenticar("ana", "outra-senha")).ok).toBe(true);
    expect((await autenticar("ana", "senha-boa-1")).ok).toBe(false);
  });
  it("troféus: ergue uma vez, e desmarcar devolve só o que deixou de valer", async () => {
    await encher(1, 100);
    await j.erguerTrofeus(1, ["primeira", "completa", "inventado"]);
    await j.erguerTrofeus(1, ["primeira"]);
    await j.devolverTrofeus();
    expect([...(await j.trofeusErguidos(1))].sort()).toEqual(["completa", "primeira"]);
    await definirMarca(1, (await cartelaAtual(1))!.bolinhas[0].id, false);
    await j.devolverTrofeus();
    expect([...(await j.trofeusErguidos(1))]).toEqual(["primeira"]);
    expect((await j.trofeusErguidos(2)).size).toBe(0);
  });
  it("cópia traz só o que está marcado, com o andamento da cartela", async () => {
    await encher(1, 100);
    await criarCartela(2, 100);
    expect((await historico()).registros.reduce((a, h) => a + h.valor, 0)).toBe(100);
    expect((await todasAsMarcas()).at(-1)!.parte).toBe(1);
  });
});

describe("previsão e lembrete", () => {
  const m = (dia: string, valor = 100, usuarioId = 1) => ({ dia, valor, usuarioId });
  it("prevê pelo ritmo recente", () => {
    const hoje = "2026-12-26";
    expect(prever([], 100, hoje).tipo).toBe("cedo");
    expect(prever([m("2026-12-21")], 100, hoje).tipo).toBe("cedo");
    expect(prever([m("2026-12-17")], 500, hoje)).toEqual({ tipo: "mes", mes: "2027-02" }); // 10 por dia, 50 dias
    expect(prever([m("2026-01-01")], 500, hoje).tipo).toBe("parado");
    expect(prever([m("2026-12-17", 5)], 20000, hoje).tipo).toBe("longe");
    expect(emQueMes("2027-02", hoje)).toBe("em fevereiro de 2027");
    expect(emQueMes("2027-08", "2027-02-01")).toBe("em agosto");
    expect(emQueMes("2026-12", hoje)).toBe("ainda este mês");
    expect(mesAnterior("2027-01")).toBe("2026-12");
  });
  it("só aceita lembretes que existem", () => {
    expect(lerLembrete({ tipo: "mes", dia: "5", hora: "19" })).toEqual({ tipo: "mes", dia: 5, hora: 19 });
    for (const v of [{ tipo: "mes", dia: 0, hora: 19 }, { tipo: "semana", dia: 7, hora: 9 }, { tipo: "dia", hora: 3 }, { tipo: "x", dia: 1, hora: 9 }, {}]) expect(lerLembrete(v)).toBeNull();
  });
});
