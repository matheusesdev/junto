import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { banco } from "@/lib/banco";
import { abrirSessao, autenticar, criarConta, fecharSessao, usuarioDaSessao } from "@/lib/contas";
import { cartelaAtual, criarCartela, definirMarca, todasAsMarcas, totais } from "@/lib/cartelas";

// Apaga tudo a cada teste: só roda contra um banco cujo nome termina em _teste.
const url = process.env.DATABASE_URL_TESTE ?? "";
const pronto = /_teste$/.test(url);
const conta = (login: string, codigo = "convite") => criarConta({ nome: login, login, senha: "senha-boa-1", codigo });

describe.skipIf(!pronto)("banco", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.CODIGO_CONVITE = "convite";
    await banco().query(await readFile("sql/001_inicial.sql", "utf8"));
  });
  beforeEach(() => banco().query("truncate usuarios, sessoes, cartelas, bolinhas restart identity cascade"));
  afterAll(() => banco().end());

  it("aceita só duas contas, mesmo criadas ao mesmo tempo", async () => {
    const r = await Promise.all([conta("ana"), conta("beto"), conta("caio")]);
    expect(r.filter((x) => x.ok)).toHaveLength(2);
  });
  it("exige o código de convite e recusa usuário repetido", async () => {
    expect((await conta("ana", "chute")).ok).toBe(false);
    expect((await conta("ana")).ok).toBe(true);
    expect((await conta("ANA")).ok).toBe(false);
  });
  it("entra com a senha certa e bloqueia após 8 erros", async () => {
    await conta("ana");
    expect((await autenticar(" Ana ", "senha-boa-1")).ok).toBe(true);
    expect((await autenticar("ninguem", "x")).ok).toBe(false);
    for (let i = 0; i < 8; i++) expect((await autenticar("ana", "errada")).ok).toBe(false);
    expect((await autenticar("ana", "senha-boa-1")).ok).toBe(false);
  });
  it("sessão vale até sair ou vencer", async () => {
    await conta("ana");
    const { token } = await abrirSessao(1);
    expect((await usuarioDaSessao(token))?.nome).toBe("ana");
    await fecharSessao(token);
    expect(await usuarioDaSessao(token)).toBeNull();
    const outra = await abrirSessao(1);
    await banco().query("update sessoes set expira_em = now() - interval '1 second'");
    expect(await usuarioDaSessao(outra.token)).toBeNull();
  });
  it("marca uma vez só, desfaz, e não mexe na cartela do outro", async () => {
    await conta("ana");
    await conta("beto");
    await criarCartela(1, 500);
    const b = (await cartelaAtual(1))!.bolinhas[0];
    expect(await definirMarca(2, b.id, true)).toBe(false);
    await Promise.all([definirMarca(1, b.id, true), definirMarca(1, b.id, true)]);
    expect((await totais()).get(1)).toBe(b.valor);
    expect(await definirMarca(2, b.id, false)).toBe(false);
    expect(await definirMarca(1, b.id, false)).toBe(true);
    expect((await totais()).size).toBe(0);
    expect(await definirMarca(1, "1 or 1=1", true)).toBe(false);
  });
  it("troca a cartela em branco, protege a que está em andamento e soma as completas", async () => {
    await conta("ana");
    await Promise.all([criarCartela(1, 100), criarCartela(1, 200)]);
    await criarCartela(1, 100);
    let c = (await cartelaAtual(1))!;
    expect([c.numero, c.meta]).toEqual([1, 100]);
    await definirMarca(1, c.bolinhas[0].id, true);
    expect((await criarCartela(1, 300)).ok).toBe(false);
    for (const b of c.bolinhas) await definirMarca(1, b.id, true);
    expect((await criarCartela(1, 300)).ok).toBe(true);
    c = (await cartelaAtual(1))!;
    expect([c.numero, c.meta]).toEqual([2, 300]);
    expect((await totais()).get(1)).toBe(100);
  });
  it("conta o dia no horário de São Paulo", async () => {
    await conta("ana");
    await criarCartela(1, 100);
    await banco().query("update bolinhas set marcada_em = '2027-01-01T01:30:00Z' where posicao = 1");
    expect((await todasAsMarcas())[0].dia).toBe("2026-12-31");
  });
});
