import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { banco } from "@/lib/banco";
import { abrirSessao, autenticar, criarConta, fecharSessao, usuarioDaSessao } from "@/lib/contas";
import { aparelhosDe, esquecerAparelho, guardarAparelho, lerInscricao, novidadeDe } from "@/lib/avisos";
import { cartelaAtual, criarCartela, definirMarca, todasAsMarcas, versao } from "@/lib/cartelas";

// Apaga tudo a cada teste: só roda contra um banco cujo nome termina em _teste.
const url = process.env.DATABASE_URL_TESTE ?? "";
const pronto = /_teste$/.test(url);
const somaDe = async (id: number) => (await todasAsMarcas(1)).reduce((a, m) => a + (m.lado === id ? m.valor : 0), 0);
const conta = (login: string, codigo = "convite") => criarConta({ nome: login, login, senha: "senha-boa-1", codigo });

describe.skipIf(!pronto)("banco", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.CODIGO_CONVITE = "convite";
    for (const f of ["001_inicial", "002_avisos", "003_jogo", "004_trofeus", "005_pote", "006_caminho", "007_cinco", "008_simples", "009_supabase", "010_casais"]) await banco().query(await readFile(`sql/${f}.sql`, "utf8"));
  });
  beforeEach(() => banco().query("truncate casais, usuarios, sessoes, cartelas, bolinhas restart identity cascade"));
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
    expect(await somaDe(1)).toBe(b.valor);
    expect(await definirMarca(2, b.id, false)).toBe(false);
    expect(await definirMarca(1, b.id, false)).toBe(true);
    expect(await somaDe(1)).toBe(0);
    expect(await definirMarca(1, "1 or 1=1", true)).toBe(false);
  });
  it("avisa uma vez, junta toques seguidos e ignora o que foi desfeito", async () => {
    await conta("ana");
    await criarCartela(1, 500);
    const [a, b, c] = (await cartelaAtual(1))!.bolinhas;
    for (const x of [a, b, c]) await definirMarca(1, x.id, true);
    await definirMarca(1, c.id, false);
    expect(await novidadeDe(1, 8)).toBeNull(); // ainda marcando
    const juntas = await Promise.all([novidadeDe(1, 0), novidadeDe(1, 0)]);
    expect(juntas.filter((v) => v !== null)).toEqual([a.valor + b.valor]);
    await definirMarca(1, a.id, false);
    expect(await novidadeDe(1, 0)).toBeNull();
    await definirMarca(1, c.id, true);
    expect(await novidadeDe(1, 0)).toBe(c.valor);
  });
  it("aparelho só vale para quem está com a sessão aberta nele", async () => {
    await conta("ana");
    await conta("beto");
    const i = { endpoint: "https://fcm.googleapis.com/x", p256dh: "p", auth: "a" };
    const ana = (await abrirSessao(1)).token;
    await guardarAparelho(ana, i);
    await esquecerAparelho(2, i.endpoint);
    expect(await aparelhosDe(1)).toEqual([i]);
    await guardarAparelho((await abrirSessao(2)).token, i); // o outro entrou no mesmo celular
    expect(await aparelhosDe(1)).toEqual([]);
    expect(await aparelhosDe(2)).toEqual([i]);
    await guardarAparelho(ana, i);
    await fecharSessao(ana);
    expect(await aparelhosDe(1)).toEqual([]);
  });
  it("a versão muda ao marcar e ao desmarcar", async () => {
    await conta("ana");
    await criarCartela(1, 500);
    const { id } = (await cartelaAtual(1))!.bolinhas[0];
    const antes = await versao(1);
    expect(await versao(1)).toBe(antes);
    await definirMarca(1, id, true);
    const marcada = await versao(1);
    expect(marcada).not.toBe(antes);
    await definirMarca(1, id, false);
    expect(await versao(1)).not.toBe(marcada);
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
    expect(await somaDe(1)).toBe(100);
  });
  it("conta o dia no horário de São Paulo", async () => {
    await conta("ana");
    await criarCartela(1, 100);
    await banco().query("update bolinhas set marcada_em = '2027-01-01T01:30:00Z' where posicao = 1");
    expect((await todasAsMarcas(1))[0].dia).toBe("2026-12-31");
  });
});

describe("inscrição de avisos", () => {
  const keys = { p256dh: Buffer.alloc(65, 4).toString("base64url"), auth: Buffer.alloc(16, 1).toString("base64url") };
  it("aceita os serviços dos navegadores e recusa outros endereços", () => {
    for (const h of ["fcm.googleapis.com", "web.push.apple.com", "updates.push.services.mozilla.com"])
      expect(lerInscricao({ endpoint: `https://${h}/abc`, keys })).toMatchObject(keys);
    for (const endpoint of ["http://fcm.googleapis.com/a", "https://localhost/a", "https://fcm.googleapis.com.mau.com/a", "https://fcm.googleapis.com:8080/a", "https://mau.com/push.apple.com", "x", 5, null])
      expect(lerInscricao({ endpoint, keys })).toBeNull();
    expect(lerInscricao({ endpoint: "https://fcm.googleapis.com/a", keys: { ...keys, auth: "x" } })).toBeNull();
    expect(lerInscricao(null)).toBeNull();
  });
});
