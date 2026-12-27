import { readFile } from "node:fs/promises";
import { fotoDoMarco, guardarMarco, marcos, marcoVisto, tirarMarco, verMarco } from "@/lib/caminho";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { banco } from "@/lib/banco";
import { abrirSessao, autenticar, criarConta, criarRecuperacao, temRecuperacao, trocarSenha, usuarioDaSessao } from "@/lib/contas";
import { bolinhasNoPote, cartelaAtual, criarCartela, definirMarca, definirMarcas, historico, todasAsMarcas, versao } from "@/lib/cartelas";
import * as d from "@/lib/dinheiro";
import * as j from "@/lib/jogo";
import * as b from "@/lib/bilhetes";
import { acordar } from "@/lib/acordar";
import { copiarSeFalta, lacradoDe, TABELAS } from "@/lib/copias";
import { esconderPassos, sobrePassos } from "@/lib/passos";
import { combinar, descombinar, duplas } from "@/lib/dupla";
import { restaurar } from "../scripts/restaurar.mjs";
import { strFromU8, unzipSync } from "fflate";
import { emQueMes, hojeAqui, lerLembrete, mesAnterior, prever } from "@/lib/regras";

const url = process.env.DATABASE_URL_TESTE ?? "";
const conta = (login: string) => criarConta({ nome: login, login, senha: "senha-boa-1", codigo: "convite" });
const jpeg = Buffer.from("ffd8ffe000", "hex");

describe.skipIf(!/_teste$/.test(url))("jogo no banco", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    process.env.CODIGO_CONVITE = "convite";
    for (const f of ["001_inicial", "002_avisos", "003_jogo", "004_trofeus", "005_pote", "006_caminho", "007_cinco", "008_simples", "003_jogo", "004_trofeus", "005_pote", "006_caminho", "007_cinco", "008_simples", "009_supabase", "009_supabase"]) await banco().query(await readFile(`sql/${f}.sql`, "utf8"));
  });
  beforeEach(async () => {
    await banco().query("truncate usuarios, sessoes, cartelas, bolinhas, objetivo, copias, bilhetes restart identity cascade");
    await conta("ana");
    await conta("beto");
  });
  afterAll(() => banco().end());
  const encher = async (id: number, meta: number) => {
    await criarCartela(id, meta);
    for (const b of (await cartelaAtual(id))!.bolinhas) await definirMarca(id, b.id, true);
  };

  it("dinheiro extra: marca todas ou nenhuma, só as da própria cartela", async () => {
    await criarCartela(1, 300); await criarCartela(2, 300);
    const [minhas, dele] = [(await cartelaAtual(1))!.bolinhas, (await cartelaAtual(2))!.bolinhas];
    const ids = minhas.slice(0, 3).map((x) => x.id);
    expect(await definirMarcas(1, [...ids, dele[0].id], true)).toBe(false);
    expect(await todasAsMarcas()).toHaveLength(0);
    expect(await Promise.all([definirMarcas(1, ids, true), definirMarcas(1, ids, true)])).toEqual(expect.arrayContaining([true, false]));
    expect(await todasAsMarcas()).toHaveLength(3);
    expect(await definirMarcas(1, [minhas[2].id, minhas[3].id], true)).toBe(false); // uma já estava marcada
    expect(await definirMarcas(1, ids, false)).toBe(true);
    expect([await definirMarcas(1, [], true), await definirMarcas(1, ["1; drop"], true), (await todasAsMarcas()).length]).toEqual([false, false, 0]);
  });
  it("rendimento: só o que sobrou na conferência, uma vez, e vira bolinha dourada", async () => {
    await encher(1, 200);
    await j.definirObjetivo({ nome: "Praia", valor: 250, novo: false });
    expect((await d.render({ id: 1 }, 50)).ok).toBe(false); // ninguém contou ainda
    await d.conferir({ id: 1 }, 260);
    expect((await d.render({ id: 1 }, 61)).ok).toBe(false);
    const antes = await versao();
    const r = await Promise.all([d.render({ id: 1 }, 60), d.render({ id: 1 }, 60)]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await versao()).not.toBe(antes);
    const pote = await bolinhasNoPote(500);
    expect(pote.bolinhas.at(-1)).toMatchObject({ valor: 60, dono: 3, id: "-1" });
    expect(await d.conferir({ id: 2 }, 260)).toMatchObject({ valor: { esperado: 260 } });
    // alcançado com a ajuda do rendimento: dá para começar outro
    await j.definirObjetivo({ nome: "Sofá", valor: 500, novo: true });
    expect((await j.objetivoAtual())!.base).toBe(250);
    await d.desfazerRendimento("1");
    expect(await d.rendimentos()).toEqual([]);
  });
  it("objetivo com data: guarda de onde partiu, recomeça ao mudar a data e some no próximo", async () => {
    await encher(1, 200);
    const por = (prazo: string | null, hoje: string, valor = 500, novo = false) => j.definirObjetivo({ nome: "Praia", valor, prazo, novo }, hoje);
    for (const ruim of ["2026-12-01", "2026-11-30", "2027-02-30", "2099-01-01", "ontem"]) expect((await por(ruim, "2026-12-01")).ok).toBe(false);
    expect((await j.objetivoAtual())).toBeNull();
    expect((await por("2027-03-01", "2026-12-01")).ok).toBe(true);
    expect((await j.objetivoAtual())!.prazo).toEqual({ ate: "2027-03-01", desde: "2026-12-01", de: 200 });
    await por("2027-03-01", "2027-01-10", 600); // só o valor: a conta continua de onde partiu
    expect((await j.objetivoAtual())!.prazo!.desde).toBe("2026-12-01");
    expect((await por("2027-03-01", "2027-04-01", 600)).ok).toBe(true); // passou, mas não impede mudar o resto
    await por("2027-06-01", "2027-04-01", 200);
    expect((await j.objetivoAtual())!.prazo!.desde).toBe("2027-04-01");
    await por("2027-06-01", "2027-04-02", 300, true); // próximo objetivo, mesma data: parte do zero
    expect((await j.objetivoAtual())!).toMatchObject({ base: 200, prazo: { ate: "2027-06-01", desde: "2027-04-02", de: 0 } });
    await por(null, "2027-04-02", 300);
    expect((await j.objetivoAtual())!.prazo).toBeNull();
  });
  it("primeiros passos: sabe do bilhete e de quem fechou", async () => {
    expect(await sobrePassos(1)).toEqual({ bilhete: false, avisos: false, fechados: false });
    await j.definirObjetivo({ nome: "Praia", valor: 400, novo: false });
    await b.escreverBilhete({ id: 1 }, { base: 0, parte: 25, texto: "oi" });
    await esconderPassos(1);
    expect([await sobrePassos(1), (await sobrePassos(2)).fechados]).toEqual([{ bilhete: true, avisos: false, fechados: true }, false]);
  });
  it("bilhete: lacrado até chegar, sem vazar o texto, e só quem recebe abre", async () => {
    await j.definirObjetivo({ nome: "Praia", valor: 400, novo: false });
    const novo = (id: number, parte: number, texto = "te amo\n\n\n\nmuito") => b.escreverBilhete({ id }, { base: 0, parte, texto });
    expect(await novo(1, 50)).toEqual({ ok: true, valor: { novo: true } });
    expect(await novo(1, 50, "mudei")).toEqual({ ok: true, valor: { novo: false } });
    expect([(await novo(1, 30)).ok, (await novo(1, 75, " ")).ok, (await novo(1, 75, "x".repeat(501))).ok, (await b.escreverBilhete({ id: 1 }, { base: 9, parte: 50, texto: "x" })).ok]).toEqual([false, false, false, false]);
    expect((await b.bilhetes({ id: 1 }))[0]).toMatchObject({ texto: "mudei", chegou: false });
    expect((await b.bilhetes({ id: 2 }))[0]).toMatchObject({ texto: null, chegou: false });
    await b.abrirBilhete(2, "1"); // cedo demais
    expect((await b.bilhetes({ id: 2 }))[0]).toMatchObject({ texto: null, lido: false });
    await b.rasgarBilhete({ id: 2 }, "1");
    await encher(2, 200);
    expect((await b.bilhetes({ id: 2 }))[0]).toMatchObject({ texto: "mudei", chegou: true, lido: false });
    expect([(await novo(1, 50)).ok, (await novo(2, 25)).ok]).toEqual([false, false]);
    await b.rasgarBilhete({ id: 1 }, "1"); // já chegou: não dá para arrepender
    await b.abrirBilhete(1, "1"); // quem escreveu não abre
    expect((await b.bilhetes({ id: 1 }))[0].lido).toBe(false);
    await b.abrirBilhete(2, "1");
    await d.retirar({ id: 1 }, { valor: 150, motivo: "x", doObjetivo: false });
    expect((await b.bilhetes({ id: 2 }))[0]).toMatchObject({ lido: true, texto: "mudei" }); // aberto continua aberto
  });
  it("banco: toda tabela fechada para acesso de fora, e o sinal de vida fica anotado", async () => {
    const { rows } = await banco().query("select relname from pg_class where relkind = 'r' and relnamespace = current_schema()::regnamespace and not relrowsecurity");
    expect(rows).toEqual([]);
    const antes = await acordar(), depois = await acordar();
    expect(depois.getTime()).toBeGreaterThan(antes.getTime());
    expect((await banco().query("select count(*)::int as n from sinal_de_vida")).rows[0].n).toBe(1);
  });
  it("mês em dupla: combina, muda, desfaz só no prazo, e suspende a aposta", async () => {
    const ok = async (mes: string, meta: number, hoje: string) => (await combinar({ id: 1 }, { mes, meta }, hoje)).ok;
    expect([await ok("2026-12", 300, "2026-12-06"), await ok("2027-02", 300, "2026-12-06"), await ok("2027-01", 49, "2026-12-06"), await ok("2027-01", NaN, "2026-12-06")]).toEqual([false, false, false, false]);
    expect(await combinar({ id: 1 }, { mes: "2027-01", meta: 300 }, "2026-12-06")).toMatchObject({ valor: { mudou: true } });
    expect(await combinar({ id: 2 }, { mes: "2027-01", meta: 300 }, "2026-12-06")).toMatchObject({ valor: { mudou: false } });
    expect((await descombinar("2027-01", "2027-01-06")).ok).toBe(false);
    expect((await descombinar("2027-01", "2027-01-05")).ok).toBe(true);
    expect((await duplas()).size).toBe(0);
    const mes = hojeAqui().slice(0, 7);
    await combinar({ id: 1 }, { mes, meta: 300 }, `${mes}-01`);
    expect((await j.apostar({ id: 1, nome: "ana" }, "paga o jantar")).ok).toBe(false);
  });
  it("cópia: uma por dia, guarda as lacradas à parte e volta igual para um banco vazio", async () => {
    const cofre = new Map<string, Uint8Array>();
    const guardar = { guardar: async (n: string, x: Uint8Array) => void cofre.set(n, x), apagar: async (l: string[]) => l.forEach((n) => cofre.delete(n)) };
    const planilha = async () => new Uint8Array([1, 2, 3]);
    const em = (dia: string) => copiarSeFalta(guardar, planilha, new Date(`${dia}T15:00:00Z`));
    expect(await em("2026-12-26")).toBeNull(); // nada para copiar
    await encher(1, 200); await criarCartela(2, 500);
    await j.definirObjetivo({ nome: "Praia", valor: 400, foto: jpeg, novo: false });
    await guardarMarco({ id: 1 }, { base: 0, parte: 25, foto: jpeg, frase: "ê, começo" });
    await b.escreverBilhete({ id: 1 }, { base: 0, parte: 100, texto: "segredo grande" });
    await j.provocar({ id: 1 }, "surpresa escondida");
    await d.conferir({ id: 1 }, 230); await d.render({ id: 1 }, 30);
    await d.retirar({ id: 2 }, { valor: 10, motivo: "Pão", doObjetivo: false });
    await combinar({ id: 1 }, { mes: "2027-01", meta: 300 }, "2026-12-20");
    // Falhou no meio: não conta como feita.
    await expect(copiarSeFalta({ ...guardar, guardar: async () => { throw new Error("fora do ar"); } }, planilha, new Date("2026-12-26T15:00:00Z"))).rejects.toThrow();
    const arquivo = (await em("2026-12-26"))!;
    expect([arquivo, await em("2026-12-26"), await em("2026-12-27")]).toEqual(["copias/2026-12-26.zip", null, "copias/2026-12-27.zip"]);
    const zip = cofre.get(arquivo)!, lacrado = JSON.parse(strFromU8(cofre.get(lacradoDe(arquivo))!));
    const dentro = unzipSync(zip);
    expect(Object.keys(dentro).sort()).toEqual(["dados.json", "fotos/caminho-0-25.jpg", "fotos/objetivo.jpg", "junto.xlsx", "leia-me.txt"]);
    expect(Buffer.from(dentro["fotos/objetivo.jpg"])).toEqual(jpeg);
    expect(strFromU8(dentro["dados.json"])).not.toMatch(/segredo grande|surpresa escondida|senha_hash|recuperacao_hash/);

    const foto = async () => Object.fromEntries(await Promise.all(TABELAS.map(async (t) => [t, (await banco().query(`select * from ${t} order by 1, 2`)).rows])));
    const antes = await foto();
    const c = await banco().connect();
    try {
      await expect(restaurar(c, zip, lacrado)).rejects.toThrow(/já tem contas/);
      await c.query("truncate usuarios, sessoes, cartelas, bolinhas, objetivo, copias, bilhetes restart identity cascade");
      await restaurar(c, zip, lacrado);
    } finally { c.release(); }
    expect(await foto()).toEqual(antes);
    expect((await autenticar("ana", "senha-boa-1")).ok).toBe(true);
    expect((await d.retirar({ id: 1 }, { valor: 5, motivo: "depois", doObjetivo: false })).ok).toBe(true); // a numeração continua
    // Ficam as 14 últimas e a primeira de cada um dos 12 últimos meses. (O banco devolvido não conhece as cópias antigas.)
    cofre.clear();
    for (let i = 0; i < 40; i++) await em(new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10)); // até 12 de março
    const zips = () => [...cofre.keys()].filter((n) => n.endsWith(".zip")).map((n) => n.slice(7, 17)).sort();
    expect([zips().length, zips()[0], zips()[1], cofre.size]).toEqual([15, "2027-02-01", "2027-02-27", 30]);
    for (let i = 3; i <= 16; i++) await em(new Date(Date.UTC(2027, i, 5)).toISOString().slice(0, 10)); // um por mês, até maio de 2028
    expect([zips().length, zips()[0]]).toEqual([14, "2027-04-05"]);
  });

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
    expect(await j.objetivoAtual()).toEqual({ nome: "Sofá", valor: 500, base: 200, foto: null, prazo: null });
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
  it("retirada: não passa do que há, leva as bolinhas mais antigas e pode ser desfeita", async () => {
    const tirar = (valor: number, doObjetivo = false, motivo = " Passagens  de ônibus ") => d.retirar({ id: 1 }, { valor, motivo, doObjetivo });
    expect((await tirar(10)).ok).toBe(false);
    await encher(1, 200);
    const antes = await versao();
    for (const r of [tirar(201), tirar(0), tirar(1.5), tirar(NaN), tirar(10, false, " "), tirar(10, false, "x".repeat(61))]) expect((await r).ok).toBe(false);
    expect((await Promise.all([tirar(120), tirar(120)])).filter((r) => r.ok)).toHaveLength(1);
    expect(await versao()).not.toBe(antes);
    const [r] = await d.retiradas();
    expect(r).toMatchObject({ usuarioId: 1, valor: 120, motivo: "Passagens de ônibus", doObjetivo: false });
    const pote = await bolinhasNoPote(500);
    const soma = pote.bolinhas.reduce((a, b) => a + b.valor, 0);
    expect(soma).toBeGreaterThanOrEqual(80);
    expect(soma).toBeLessThan(180);
    expect(pote.quantas).toBe(pote.bolinhas.length);
    expect((await todasAsMarcas()).reduce((a, m) => a + m.valor, 0)).toBe(200);
    await d.desfazerRetirada("x' or 1=1");
    expect(await d.retiradas()).toHaveLength(1);
    await d.desfazerRetirada(r.id);
    expect(await d.retiradas()).toEqual([]);
  });
  it("o próximo objetivo só começa se o dinheiro do atual não saiu para outra coisa", async () => {
    await encher(1, 200);
    await d.retirar({ id: 1 }, { valor: 50, motivo: "antes do objetivo", doObjetivo: true });
    expect((await d.retiradas())[0].doObjetivo).toBe(false); // ainda não havia objetivo
    const praia = { nome: "Praia", valor: 150, novo: false };
    await j.definirObjetivo(praia);
    await d.retirar({ id: 2 }, { valor: 10, motivo: "pizza", doObjetivo: false });
    await j.definirObjetivo({ nome: "Sofá", valor: 500, novo: true });
    expect((await j.objetivoAtual())!.base).toBe(0);
    await d.desfazerRetirada((await d.retiradas())[1].id);
    await j.definirObjetivo(praia);
    await d.retirar({ id: 2 }, { valor: 150, motivo: "hotel", doObjetivo: true });
    await j.definirObjetivo({ nome: "Sofá", valor: 500, novo: true });
    expect((await j.objetivoAtual())!.base).toBe(150);
  });
  it("conferência guarda o que havia e o que se esperava", async () => {
    await encher(1, 200);
    await d.retirar({ id: 1 }, { valor: 50, motivo: "pizza", doObjetivo: false });
    const antes = await versao();
    expect(await d.conferir({ id: 2 }, 130)).toEqual({ ok: true, valor: { valor: 130, esperado: 150 } });
    expect(await versao()).not.toBe(antes);
    for (const v of [-1, 1.5, NaN, 1_000_000]) expect((await d.conferir({ id: 2 }, v)).ok).toBe(false);
    expect(await d.conferencias()).toMatchObject([{ usuarioId: 2, valor: 130, esperado: 150 }]);
  });
  it("fotos do caminho: só onde já chegaram, no objetivo certo, e o álbum antigo fica", async () => {
    const foto = Buffer.from("ffd8ff01", "hex"), outra = Buffer.from("ffd8ff02", "hex");
    const ok = async (base: number, parte: number, f: Buffer | undefined, frase = "") => (await guardarMarco({ id: 1 }, { base, parte, foto: f, frase })).ok;
    expect(await ok(0, 25, foto)).toBe(false); // sem objetivo
    await j.definirObjetivo({ nome: "Praia", valor: 200, novo: false });
    expect(await ok(0, 25, foto)).toBe(false); // ainda não chegaram
    await encher(1, 100);
    expect([await ok(0, 25, foto, "começo"), await ok(0, 50, foto), await ok(0, 75, foto), await ok(0, 30, foto), await ok(5, 25, foto)]).toEqual([true, true, false, false, false]);
    expect([await ok(0, 25, Buffer.from("png")), await ok(0, 25, undefined, "x".repeat(81))]).toEqual([false, false]);
    const antes = await versao();
    expect(await guardarMarco({ id: 2 }, { base: 0, parte: 25, frase: "só a frase" })).toEqual({ ok: true, valor: { novo: false } });
    expect(await versao()).not.toBe(antes);
    expect((await marcos())[0]).toMatchObject({ usuarioId: 1, frase: "só a frase", objetivo: "Praia" });
    await guardarMarco({ id: 2 }, { base: 0, parte: 25, foto: outra, frase: "" });
    expect(await fotoDoMarco((await marcos())[0].id)).toEqual(outra);
    await j.definirObjetivo({ nome: "Praia em julho", valor: 100, novo: false });
    await j.definirObjetivo({ nome: "Sofá", valor: 100, novo: true });
    expect((await marcos()).map((m) => m.objetivo)).toEqual(["Praia em julho", "Praia em julho"]);
    expect(await ok(0, 100, foto)).toBe(false); // o álbum antigo não ganha mais fotos
    await tirarMarco((await marcos())[0].id);
    expect(await marcos()).toHaveLength(1);
    await verMarco(1, 100_025); await verMarco(1, 50); await verMarco(1, NaN);
    expect([await marcoVisto(1), await marcoVisto(2)]).toEqual([100_025, 0]);
  });
  it("comemoração do desafio não volta para trás", async () => {
    await d.verDesafio(1, 2970);
    await d.verDesafio(1, 2969);
    await d.verDesafio(1, NaN);
    expect([await d.desafioVisto(1), await d.desafioVisto(2)]).toEqual([2970, 0]);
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
