import { readFile } from "node:fs/promises";
import { fotoDoMarco, guardarMarco, marcos, marcoVisto, tirarMarco, verMarco } from "@/lib/caminho";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { banco, transacao } from "@/lib/banco";
import { abrirSessao, autenticar, criarRecuperacao, dadosDaConta, parceiroDe, porNoCasal, travarCasal, trocarSenha, usuarioDaSessao, type Eu } from "@/lib/contas";
import { bolinhasNoPote, cartelaAtual, criarCartela, definirMarca, definirMarcas, historico, todasAsMarcas, ultimosRegistros, versao } from "@/lib/cartelas";
import * as d from "@/lib/dinheiro";
import * as j from "@/lib/jogo";
import * as b from "@/lib/bilhetes";
import { apagarConta, meusDados } from "@/lib/conta";
import { acordar } from "@/lib/acordar";
import { copiarSeFalta, lacradoDe, montarCopia, TABELAS } from "@/lib/copias";
import { apagarMetaPessoal, criarMetaPessoal, marcarPessoal, metaPessoal, metasFeitas, mudarMetaPessoal, proximaEtapa, terminarMetaPessoal } from "@/lib/pessoal";
import { proporDivisao, responderDivisao } from "@/lib/divisao";
import { esconderPassos, sobrePassos } from "@/lib/passos";
import { combinar, descombinar, duplas } from "@/lib/dupla";
import { restaurar } from "../scripts/restaurar.mjs";
import type { PoolClient } from "pg";
import { pessoa } from "./pessoa";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { definirRitmo, escolhasDeRitmo } from "@/lib/ritmos";
import { emQueMes, hojeAqui, lerLembrete, mesAnterior, prever } from "@/lib/regras";
const REDE = "203.0.113.50";

const url = process.env.DATABASE_URL_TESTE ?? "";

// Os números das pessoas de propósito não são 1 e 2, os lados delas: quem confundir os dois quebra aqui.
const CASAL = 6, ANA = { id: 11, casal: CASAL, nome: "ana" }, BETO = { id: 12, casal: CASAL, nome: "beto" };
// Outro casal, com de tudo um pouco, em todos os testes. No fim de cada um, nada dele pode ter mudado.
const VIZINHOS = 7, CAIO = { id: 13, casal: VIZINHOS, nome: "caio" }, DUDA = { id: 14, casal: VIZINHOS, nome: "duda" };
const jpeg = Buffer.from("ffd8ffe000", "hex");

describe.skipIf(!/_teste$/.test(url))("jogo no banco", () => {
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    for (const f of ["001_inicial", "002_avisos", "003_jogo", "004_trofeus", "005_pote", "006_caminho", "007_cinco", "008_simples", "003_jogo", "004_trofeus", "005_pote", "006_caminho", "007_cinco", "008_simples", "009_supabase", "010_casais", "011_cadastro", "012_abertura", "013_metas", "014_passeio", "015_cores", "001_inicial", "009_supabase", "010_casais", "011_cadastro", "012_abertura", "013_metas", "014_passeio", "015_cores", "016_painel", "017_avaliacoes", "018_versao", "019_copia_das_fotos", "020_ritmo", "020_ritmo"]) await banco().query(await readFile(`sql/${f}.sql`, "utf8"));
  });
  const limpar = () => banco().query("truncate casais, usuarios, sessoes, cartelas, bolinhas, objetivo, copias, copias_fotos, bilhetes restart identity cascade");
  const encher = async (id: number, meta: number) => {
    await criarCartela(id, meta);
    expect(await definirMarcas(id, (await cartelaAtual(id))!.bolinhas.map((b) => b.id), true)).toBe(true);
  };
  /** Uma cópia no formato de antes de existirem vários casais. */
  const antiga = () => {
    const conta = (id: number, nome: string) => ({ id, nome, login: nome.toLowerCase(), falhas: 0, criado_em: `2026-10-0${id}T12:00:00Z`, avisado_ate: "2026-10-05T12:00:00Z", passos_fechados: false });
    const dados = {
      usuarios: [conta(1, "Rui"), conta(2, "Lia")], cartelas: [{ id: 5, usuario_id: 1, numero: 1, meta: 100, criada_em: "2026-10-05T12:00:00Z" }],
      bolinhas: [{ id: 9, cartela_id: 5, posicao: 1, valor: 100, marcada_em: "2026-10-06T12:00:00Z" }], objetivo: [{ id: 1, nome: "Serra", valor: 300, base: 0, foto: null, mudado_em: "2026-10-05T12:00:00Z" }],
      apostas: [{ mes: "2026-12", premio: "cozinha", usuario_id: 2, mudada_em: "2026-12-01T12:00:00Z" }], provocacoes: [], bilhetes: [], marcos: [], meses_em_dupla: [],
    };
    return { zip: zipSync({ "dados.json": strToU8(JSON.stringify(dados)) }), lacrado: { usuarios: [1, 2].map((id) => ({ id, senha_hash: "x", recuperacao_hash: null })), bilhetes: [], provocacoes: [] } };
  };
  /** Tudo o que há de um casal no banco. */
  const tudoDe = async (casal: number) => {
    const { zip, lacrado } = await montarCopia({ casal, planilha: new Uint8Array() });
    const pessoais = (await banco().query("select m.*, b.id as bolinha, b.marcada_em from metas_pessoais m join bolinhas_pessoais b on b.meta_id = m.id join usuarios u on u.id = m.usuario_id where u.casal_id = $1 order by b.id", [casal])).rows;
    return { dados: JSON.parse(strFromU8(unzipSync(zip)["dados.json"])), lacrado: JSON.parse(strFromU8(lacrado)), pessoais };
  };
  const comConexao = async (fazer: (c: PoolClient) => Promise<void>) => { const c = await banco().connect(); try { await fazer(c); } finally { c.release(); } };
  let vizinhos: Awaited<ReturnType<typeof tudoDe>>;
  beforeEach(async () => {
    await limpar();
    await banco().query("select setval(pg_get_serial_sequence('casais', 'id'), 5), setval(pg_get_serial_sequence('usuarios', 'id'), 10)");
    await pessoa("ana", null);
    await pessoa("beto", CASAL);
    await transacao(async (c) => {
      const caio = (await porNoCasal(c, null, { nome: "caio", login: "caio", senhaHash: "x" }))!;
      await porNoCasal(c, caio.casal, { nome: "duda", login: "duda", senhaHash: "x" });
    });
    await encher(CAIO.id, 300); await criarCartela(DUDA.id, 200);
    await j.definirObjetivo(VIZINHOS, { nome: "Casa", valor: 400, foto: Buffer.from("ffd8ff77", "hex"), prazo: "2027-06-01", novo: false }, "2026-12-01");
    await guardarMarco(CAIO, { base: 0, parte: 50, foto: Buffer.from("ffd8ff88", "hex"), frase: "dos vizinhos" });
    await b.escreverBilhete(DUDA, { base: 0, parte: 100, texto: "bilhete dos vizinhos" });
    await b.escreverBilhete(CAIO, { base: 0, parte: 100, texto: "outro dos vizinhos" });
    await j.provocar(CAIO, "oi, vizinha");
    await j.apostar(CAIO, "lava a louça");
    await d.conferir(CAIO, 320); await d.render(CAIO, 20);
    await d.retirar(DUDA, { valor: 15, motivo: "Feira", doObjetivo: false });
    await combinar(DUDA, { mes: "2027-01", meta: 500 }, "2026-12-20");
    await j.erguerTrofeus(CAIO.id, ["primeira"]);
    await criarMetaPessoal(CAIO.id, { nome: "Segredo do Caio", valor: 300 });
    await marcarPessoal(CAIO.id, [(await metaPessoal(CAIO.id))!.bolinhas[0].id], true);
    vizinhos = await tudoDe(VIZINHOS);
  });
  afterEach(async () => { expect(await tudoDe(VIZINHOS)).toEqual(vizinhos); });
  afterAll(() => banco().end());

  it("dinheiro extra: marca todas ou nenhuma, só as da própria cartela", async () => {
    await criarCartela(ANA.id, 300); await criarCartela(BETO.id, 300);
    const [minhas, dele] = [(await cartelaAtual(ANA.id))!.bolinhas, (await cartelaAtual(BETO.id))!.bolinhas];
    const ids = minhas.slice(0, 3).map((x) => x.id);
    expect(await definirMarcas(ANA.id, [...ids, dele[0].id], true)).toBe(false);
    expect(await todasAsMarcas(CASAL)).toHaveLength(0);
    expect(await Promise.all([definirMarcas(ANA.id, ids, true), definirMarcas(ANA.id, ids, true)])).toEqual(expect.arrayContaining([true, false]));
    expect(await todasAsMarcas(CASAL)).toHaveLength(3);
    expect(await definirMarcas(ANA.id, [minhas[2].id, minhas[3].id], true)).toBe(false); // uma já estava marcada
    expect(await definirMarcas(ANA.id, ids, false)).toBe(true);
    expect([await definirMarcas(ANA.id, [], true), await definirMarcas(ANA.id, ["1; drop"], true), (await todasAsMarcas(CASAL)).length]).toEqual([false, false, 0]);
  });
  it("rendimento: só o que sobrou na conferência, uma vez, e vira bolinha dourada", async () => {
    await encher(ANA.id, 200);
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 250, novo: false });
    expect((await d.render(ANA, 50)).ok).toBe(false); // ninguém contou ainda
    await d.conferir(ANA, 260);
    expect((await d.render(ANA, 61)).ok).toBe(false);
    const antes = await versao(CASAL);
    const r = await Promise.all([d.render(ANA, 60), d.render(ANA, 60)]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await versao(CASAL)).not.toBe(antes);
    const pote = await bolinhasNoPote(CASAL, 500);
    expect(pote.bolinhas.at(-1)).toMatchObject({ valor: 60, dono: 3, id: expect.stringMatching(/^-/) });
    expect(await d.conferir(BETO, 260)).toMatchObject({ valor: { esperado: 260 } });
    // alcançado com a ajuda do rendimento: dá para começar outro
    await j.definirObjetivo(CASAL, { nome: "Sofá", valor: 500, novo: true });
    expect((await j.objetivoAtual(CASAL))!.base).toBe(250);
    await d.desfazerRendimento(CASAL, (await d.rendimentos(CASAL))[0].id);
    expect(await d.rendimentos(CASAL)).toEqual([]);
  });
  it("ritmo: vale já para a conta, e no ranking só a partir de um mês que ninguém começou", async () => {
    const mes = hojeAqui().slice(0, 7);
    const desde = async () => (await escolhasDeRitmo(CASAL)).map((e) => [e.desde, e.ritmo]);
    expect(await definirRitmo(CASAL, "semana")).toBe(false); // sem escolher, já é por semana
    expect(await desde()).toEqual([]);
    expect(await definirRitmo(CASAL, "mes")).toBe(true);
    expect(await desde()).toEqual([[mes, "mes"]]);
    await banco().query("delete from ritmos where casal_id = $1", [CASAL]);

    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 5000, prazo: `${Number(mes.slice(0, 4)) + 1}-12-31`, novo: false });
    expect(await j.planoDaPessoa(ANA.id)).toMatchObject({ ritmo: "semana" });
    await encher(BETO.id, 100);
    const antes = await versao(CASAL);
    await definirRitmo(CASAL, "mes");
    const [[quando]] = await desde();
    expect(quando > mes).toBe(true);
    expect(await versao(CASAL)).not.toBe(antes); // a tela do par se atualiza
    expect((await todasAsMarcas(CASAL)).every((m) => m.meses === undefined)).toBe(true);
    for (const p of [ANA, BETO]) expect(await j.planoDaPessoa(p.id)).toMatchObject({ ritmo: "mes" });
    expect(await escolhasDeRitmo(VIZINHOS)).toEqual([]);
    await definirRitmo(CASAL, "semana");
    expect(await desde()).toEqual([[quando, "semana"]]);
  });
  it("objetivo com data: guarda de onde partiu, recomeça ao mudar a data e some no próximo", async () => {
    await encher(ANA.id, 200);
    const por = (prazo: string | null, hoje: string, valor = 500, novo = false) => j.definirObjetivo(CASAL, { nome: "Praia", valor, prazo, novo }, hoje);
    for (const ruim of ["2026-12-01", "2026-11-30", "2027-02-30", "2099-01-01", "ontem"]) expect((await por(ruim, "2026-12-01")).ok).toBe(false);
    expect((await j.objetivoAtual(CASAL))).toBeNull();
    expect((await por("2027-03-01", "2026-12-01")).ok).toBe(true);
    expect((await j.objetivoAtual(CASAL))!.prazo).toEqual({ ate: "2027-03-01", desde: "2026-12-01", de: 200 });
    await por("2027-03-01", "2027-01-10", 600); // só o valor: a conta continua de onde partiu
    expect((await j.objetivoAtual(CASAL))!.prazo!.desde).toBe("2026-12-01");
    expect((await por("2027-03-01", "2027-04-01", 600)).ok).toBe(true); // passou, mas não impede mudar o resto
    await por("2027-06-01", "2027-04-01", 200);
    expect((await j.objetivoAtual(CASAL))!.prazo!.desde).toBe("2027-04-01");
    await por("2027-06-01", "2027-04-02", 300, true); // próximo objetivo, mesma data: parte do zero
    expect((await j.objetivoAtual(CASAL))!).toMatchObject({ base: 200, prazo: { ate: "2027-06-01", desde: "2027-04-02", de: 0 } });
    await por(null, "2027-04-02", 300);
    expect((await j.objetivoAtual(CASAL))!.prazo).toBeNull();
  });
  it("apagar a conta: some tudo o que era da pessoa, e o par segue com o objetivo certo", async () => {
    await encher(ANA.id, 600); await encher(BETO.id, 400);
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 500, novo: false });
    await guardarMarco(ANA, { base: 0, parte: 25, foto: jpeg, frase: "da ana" });
    await guardarMarco(BETO, { base: 0, parte: 50, foto: jpeg, frase: "do beto" });
    await j.definirObjetivo(CASAL, { nome: "Sofá", valor: 1000, foto: jpeg, prazo: "2027-06-01", novo: true }, "2026-12-01"); // base 500, metade feita
    await guardarMarco(BETO, { base: 500, parte: 50, foto: jpeg, frase: "outra do beto" });
    await verMarco(BETO.id, 500 * 1000 + 50);
    await b.escreverBilhete(ANA, { base: 500, parte: 100, texto: "da ana" }); await b.escreverBilhete(BETO, { base: 500, parte: 100, texto: "do beto" });
    await j.provocar(ANA, "da ana"); await j.apostar(ANA, "da ana"); await d.retirar(ANA, { valor: 5, motivo: "da ana", doObjetivo: true });
    await abrirSessao(ANA.id); await j.erguerTrofeus(ANA.id, ["primeira"]);
    const meus = unzipSync(await meusDados(ANA.id)), texto = strFromU8(meus["meus-dados.json"]);
    expect(Object.keys(meus).sort()).toEqual(["fotos/caminho-0-25.jpg", "fotos/objetivo.jpg", "meus-dados.json"]);
    expect(texto).toMatch(/da ana/);
    expect(texto).not.toMatch(/do beto|vizinh|senha_hash/);

    expect(await apagarConta(ANA, "senha-boa-1")).toEqual({ ok: true, valor: { email: null, par: BETO.id } });
    const { dados, lacrado } = await tudoDe(CASAL);
    expect(JSON.stringify([dados, lacrado])).not.toMatch(/da ana|"nome":"ana"/);
    expect([dados.usuarios.length, dados.cartelas.length, dados.marcos.length, lacrado.bilhetes.length]).toEqual([1, 1, 2, 1]);
    for (const t of ["cartelas", "sessoes", "trofeus", "retiradas"]) expect([t, (await banco().query(`select 1 from ${t} where usuario_id = $1`, [ANA.id])).rowCount]).toEqual([t, 0]);
    // Beto tinha 400 dos 1000: a base de 500 vira 200, e o objetivo novo segue com 200.
    expect(await j.objetivoAtual(CASAL)).toMatchObject({ nome: "Sofá", base: 200, prazo: { de: 200 } });
    expect((await marcos(CASAL)).map((m) => m.base)).toEqual([0, 200]);
    expect(await marcoVisto(BETO.id)).toBe(200 * 1000 + 50);
    expect(await pessoa("nova", CASAL)).toMatchObject({ lado: 1 }); // o lugar fica livre
  });
  it("primeiros passos: sabe do bilhete e de quem fechou", async () => {
    expect(await sobrePassos(ANA.id)).toEqual({ bilhete: false, avisos: false, fechados: false });
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 400, novo: false });
    await b.escreverBilhete(ANA, { base: 0, parte: 25, texto: "oi" });
    await esconderPassos(ANA.id);
    expect([await sobrePassos(ANA.id), (await sobrePassos(BETO.id)).fechados]).toEqual([{ bilhete: true, avisos: false, fechados: true }, false]);
  });
  it("bilhete: lacrado até chegar, sem vazar o texto, e só quem recebe abre", async () => {
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 400, novo: false });
    const novo = (quem: Eu, parte: number, texto = "te amo\n\n\n\nmuito") => b.escreverBilhete(quem, { base: 0, parte, texto });
    expect(await novo(ANA, 50)).toEqual({ ok: true, valor: { novo: true } });
    expect(await novo(ANA, 50, "mudei")).toEqual({ ok: true, valor: { novo: false } });
    expect([(await novo(ANA, 30)).ok, (await novo(ANA, 75, " ")).ok, (await novo(ANA, 75, "x".repeat(501))).ok, (await b.escreverBilhete(ANA, { base: 9, parte: 50, texto: "x" })).ok]).toEqual([false, false, false, false]);
    expect((await b.bilhetes(ANA))[0]).toMatchObject({ texto: "mudei", chegou: false });
    expect((await b.bilhetes(BETO))[0]).toMatchObject({ texto: null, chegou: false });
    const { id } = (await b.bilhetes(BETO))[0];
    await b.abrirBilhete(BETO, id); // cedo demais
    expect((await b.bilhetes(BETO))[0]).toMatchObject({ texto: null, lido: false });
    await b.rasgarBilhete(BETO, id);
    await encher(BETO.id, 200);
    expect((await b.bilhetes(BETO))[0]).toMatchObject({ texto: "mudei", chegou: true, lido: false });
    expect([(await novo(ANA, 50)).ok, (await novo(BETO, 25)).ok]).toEqual([false, false]);
    await b.rasgarBilhete(ANA, id); // já chegou: não dá para arrepender
    await b.abrirBilhete(ANA, id); // quem escreveu não abre
    expect((await b.bilhetes(ANA))[0].lido).toBe(false);
    await b.abrirBilhete(BETO, id);
    await d.retirar(ANA, { valor: 150, motivo: "x", doObjetivo: false });
    expect((await b.bilhetes(BETO))[0]).toMatchObject({ lido: true, texto: "mudei" }); // aberto continua aberto
  });
  it("banco: toda tabela fechada para acesso de fora, e o sinal de vida fica anotado", async () => {
    const { rows } = await banco().query("select relname from pg_class where relkind = 'r' and relnamespace = current_schema()::regnamespace and not relrowsecurity");
    expect(rows).toEqual([]);
    const antes = await acordar();
    await banco().query("update sinal_de_vida set em = em - interval '1 day'");
    const depois = await acordar();
    expect(depois.getTime()).toBeGreaterThanOrEqual(antes.getTime());
    expect((await banco().query("select count(*)::int as n from sinal_de_vida")).rows[0].n).toBe(1);
  });
  it("mês em dupla: combina, muda, desfaz só no prazo, e suspende a aposta", async () => {
    const ok = async (mes: string, meta: number, hoje: string) => (await combinar(ANA, { mes, meta }, hoje)).ok;
    expect([await ok("2026-12", 300, "2026-12-06"), await ok("2027-02", 300, "2026-12-06"), await ok("2027-01", 49, "2026-12-06"), await ok("2027-01", NaN, "2026-12-06")]).toEqual([false, false, false, false]);
    expect(await combinar(ANA, { mes: "2027-01", meta: 300 }, "2026-12-06")).toMatchObject({ valor: { mudou: true } });
    expect(await combinar(BETO, { mes: "2027-01", meta: 300 }, "2026-12-06")).toMatchObject({ valor: { mudou: false } });
    expect((await descombinar(CASAL, "2027-01", "2027-01-06")).ok).toBe(false);
    expect((await descombinar(CASAL, "2027-01", "2027-01-05")).ok).toBe(true);
    expect((await duplas(CASAL)).size).toBe(0);
    const mes = hojeAqui().slice(0, 7);
    await combinar(ANA, { mes, meta: 300 }, `${mes}-01`);
    expect((await j.apostar(ANA, "paga o jantar")).ok).toBe(false);
  });
  it("cópia: uma por dia, guarda as lacradas à parte e volta igual para um banco vazio", async () => {
    const cofre = new Map<string, Uint8Array>(), foram: string[] = [];
    const guardar = { guardar: async (n: string, x: Uint8Array) => { foram.push(n); cofre.set(n, x); }, apagar: async (l: string[]) => l.forEach((n) => cofre.delete(n)) };
    const em = (dia: string) => copiarSeFalta(guardar, new Date(`${dia}T15:00:00Z`));
    await encher(ANA.id, 200); await criarCartela(BETO.id, 500);
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 400, foto: jpeg, novo: false });
    await guardarMarco(ANA, { base: 0, parte: 25, foto: jpeg, frase: "ê, começo" });
    await b.escreverBilhete(ANA, { base: 0, parte: 100, texto: "segredo grande" });
    await j.provocar(ANA, "surpresa escondida");
    await d.conferir(ANA, 230); await d.render(ANA, 30);
    await d.retirar(BETO, { valor: 10, motivo: "Pão", doObjetivo: false });
    await combinar(ANA, { mes: "2027-01", meta: 300 }, "2026-12-20");
    // Falhou no meio: não conta como feita.
    await expect(copiarSeFalta({ ...guardar, guardar: async () => { throw new Error("fora do ar"); } }, new Date("2026-12-26T15:00:00Z"))).rejects.toThrow();
    const arquivo = (await em("2026-12-26"))!;
    expect([arquivo, await em("2026-12-26"), await em("2026-12-27")]).toEqual(["copias/2026-12-26.zip", null, "copias/2026-12-27.zip"]);
    const zip = cofre.get(arquivo)!, lacrado = JSON.parse(strFromU8(cofre.get(lacradoDe(arquivo))!));
    const dentro = unzipSync(zip);
    expect(Object.keys(dentro).sort()).toEqual(["dados.json", "leia-me.txt"]);
    // As fotos vão à parte, uma vez cada: a mesma imagem em dois lugares, ou em dois dias, é um arquivo só.
    expect([...cofre.keys()].filter((n) => n.startsWith("copias/fotos/")).length).toBe(3);
    expect(foram.filter((n) => n.endsWith(".jpg")).length).toBe(3);
    const buscar = async (n: string) => cofre.get(n)!;
    expect(strFromU8(dentro["dados.json"])).not.toMatch(/segredo grande|surpresa escondida|senha_hash|recuperacao_hash/);

    const foto = async () => Object.fromEntries(await Promise.all(TABELAS.map(async (t) => [t, (await banco().query(`select * from ${t} order by 1, 2`)).rows])));
    const antes = await foto();
    const c = await banco().connect();
    try {
      await expect(restaurar(c, zip, lacrado, buscar)).rejects.toThrow(/já tem contas/);
      await limpar();
      await restaurar(c, zip, lacrado, buscar);
    } finally { c.release(); }
    expect(await foto()).toEqual(antes);
    expect((await autenticar("ana", "senha-boa-1", REDE)).ok).toBe(true);
    expect((await d.retirar(ANA, { valor: 5, motivo: "depois", doObjetivo: false })).ok).toBe(true); // a numeração continua
    // Nenhuma cópia passa de 30 dias, nem quando não há cópia nova a fazer. (O banco devolvido não conhece as antigas.)
    cofre.clear();
    for (let i = 0; i < 40; i++) await em(new Date(Date.UTC(2027, 1, 1 + i)).toISOString().slice(0, 10)); // até 12 de março
    const zips = () => [...cofre.keys()].filter((n) => n.endsWith(".zip")).map((n) => n.slice(7, 17)).sort();
    expect([zips().length, zips()[0], cofre.size]).toEqual([31, "2027-02-10", 65]); // 31 cópias, 31 lacrados e as 3 fotos
    await limpar();
    await banco().query("insert into copias (arquivo, bytes, feita_em) values ('copias/2027-02-10.zip', 1, '2027-02-10')");
    expect([await em("2027-06-01"), zips().includes("2027-02-10")]).toEqual([null, false]);
    vizinhos = await tudoDe(VIZINHOS);
  });

  it("cópia: a foto trocada sai 30 dias depois, e uma falha no meio não repete o que já foi", async () => {
    const cofre = new Set<string>(); let cabem = 1;
    const guardar = { guardar: async (n: string) => { if (n.endsWith(".jpg") && cabem-- <= 0) throw new Error("fora do ar"); cofre.add(n); }, apagar: async (l: string[]) => l.forEach((n) => cofre.delete(n)) };
    const em = (dia: string) => copiarSeFalta(guardar, new Date(`${dia}T15:00:00Z`));
    const fotos = () => [...cofre].filter((n) => n.endsWith(".jpg")).length;
    await encher(ANA.id, 200); // os vizinhos já têm duas fotos
    await expect(em("2027-01-01")).rejects.toThrow("fora do ar");
    expect([fotos(), [...cofre].some((n) => n.endsWith(".zip"))]).toEqual([1, false]);
    cabem = 1;
    expect([await em("2027-01-01"), fotos()]).toEqual(["copias/2027-01-01.zip", 2]);
    await banco().query("update marcos set foto = $1", [jpeg]);
    cabem = 1;
    await em("2027-01-02");
    expect(fotos()).toBe(3); // a trocada ainda serve à cópia do dia 1
    await em("2027-01-31"); expect(fotos()).toBe(3);
    await em("2027-02-01"); expect(fotos()).toBe(2);
    vizinhos = await tudoDe(VIZINHOS);
  });

  it("cópia: sem ninguém guardando não há o que copiar, e a de um casal só tem o que é dele", async () => {
    await encher(ANA.id, 100);
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 400, foto: jpeg, novo: false });
    const { zip } = await montarCopia({ casal: CASAL, planilha: new Uint8Array([1, 2, 3]) });
    const dentro = unzipSync(zip);
    expect(Object.keys(dentro).sort()).toEqual(["dados.json", "fotos/objetivo.jpg", "junto.xlsx", "leia-me.txt"]);
    const dados = JSON.parse(strFromU8(dentro["dados.json"]));
    expect([dados.casais.length, dados.usuarios.length, dados.cartelas.length, dados.marcos.length, dados.retiradas.length]).toEqual([1, 2, 1, 0, 0]);
    expect(strFromU8(dentro["dados.json"])).not.toMatch(/caio|duda|vizinh|Casa|Feira/);
    await limpar();
    expect(await copiarSeFalta({ guardar: async () => {}, apagar: async () => {} })).toBeNull();
    await comConexao(async (c) => { const a = antiga(); await restaurar(c, a.zip, a.lacrado); });
    // Uma cópia de quando só existia um casal volta como o primeiro deles.
    expect(await parceiroDe(2)).toEqual({ id: 1, nome: "Rui", casal: 1, lado: 1, cor: null });
    expect(await j.objetivoAtual(1)).toMatchObject({ nome: "Serra", valor: 300 });
    expect((await j.apostas(1)).get("2026-12")).toMatchObject({ premio: "cozinha", lado: 2 });
    expect(await d.retirar({ id: 2, casal: 1 }, { valor: 5, motivo: "x", doObjetivo: false })).toMatchObject({ ok: true });
    vizinhos = await tudoDe(VIZINHOS);
  });
  it("casais: um não vê, não mexe e não espera pelo outro", async () => {
    const vazio = [todasAsMarcas(CASAL), ultimosRegistros(CASAL), marcos(CASAL), d.retiradas(CASAL), d.rendimentos(CASAL), d.conferencias(CASAL), b.bilhetes(ANA), j.naoVistas(ANA), j.naoVistas(BETO), j.provocacoesPorAno(CASAL)];
    for (const lista of await Promise.all(vazio)) expect(lista).toEqual([]);
    expect([await j.objetivoAtual(CASAL), await j.fotoDoObjetivo(CASAL), (await j.apostas(CASAL)).size, (await duplas(CASAL)).size]).toEqual([null, null, 0, 0]);
    expect([await bolinhasNoPote(CASAL, 500), await historico(CASAL)]).toEqual([{ bolinhas: [], quantas: 0 }, { registros: [], cartelas: [] }]);
    expect([(await parceiroDe(ANA.id))!.nome, (await parceiroDe(CAIO.id))!.nome]).toEqual(["beto", "duda"]);

    // Mesmo sabendo os números das coisas dos vizinhos, nada abre nem muda (o afterEach confere).
    const deles = { ...vizinhos.dados, lacrado: vizinhos.lacrado };
    const id = (l: { id: number }[]) => String(l[0].id);
    expect(await fotoDoMarco(CASAL, id(deles.marcos))).toBeNull();
    const f = (await fotoDoMarco(VIZINHOS, id(deles.marcos)))!;
    expect(f.foto!.length).toBe(4);
    // O aparelho já tem a mesma: a resposta vem sem a imagem. Com outra marca, vem com ela.
    expect(await fotoDoMarco(VIZINHOS, id(deles.marcos), [f.marca])).toEqual({ marca: f.marca, foto: null });
    expect((await fotoDoMarco(VIZINHOS, id(deles.marcos), ["0".repeat(32)]))!.foto!.length).toBe(4);
    expect(await fotoDoMarco(CASAL, id(deles.marcos), [f.marca])).toBeNull();
    expect([await definirMarca(ANA.id, id(deles.bolinhas), false), await definirMarcas(ANA.id, [id(deles.bolinhas)], false)]).toEqual([false, false]);
    await tirarMarco(CASAL, id(deles.marcos));
    await d.desfazerRetirada(CASAL, id(deles.retiradas));
    await d.desfazerRendimento(CASAL, id(deles.rendimentos));
    await j.verProvocacao(BETO, id(deles.lacrado.provocacoes));
    for (const x of deles.lacrado.bilhetes) { await b.abrirBilhete(ANA, String(x.id)); await b.rasgarBilhete(ANA, String(x.id)); }
    expect((await descombinar(CASAL, "2027-01", "2026-12-20")).ok).toBe(true);
    await j.devolverTrofeus(CASAL);

    const novidadesDeLa = await versao(VIZINHOS);
    // O mesmo mês, o mesmo ponto do caminho e o mesmo pote de contas, cada casal com o seu.
    await encher(ANA.id, 100);
    expect((await d.retirar(ANA, { valor: 101, motivo: "muito", doObjetivo: false })).ok).toBe(false);
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 200, novo: false });
    expect(await guardarMarco(ANA, { base: 0, parte: 50, foto: jpeg, frase: "nosso" })).toMatchObject({ valor: { novo: true } });
    expect((await guardarMarco(ANA, { base: 0, parte: 75, foto: jpeg, frase: "" })).ok).toBe(false); // os vizinhos já passaram daqui; eles não
    await j.definirObjetivo(CASAL, { nome: "Praia linda", valor: 200, novo: false });
    expect(await j.apostar(ANA, "lava o carro")).toMatchObject({ valor: { mudou: true } });
    expect(await combinar(ANA, { mes: "2027-01", meta: 300 }, "2026-12-20")).toMatchObject({ valor: { mudou: true } });
    expect(await guardarMarco(ANA, { base: 0, parte: 50, frase: "só nosso" })).toMatchObject({ valor: { novo: false } });
    expect(await b.escreverBilhete(BETO, { base: 0, parte: 100, texto: "oi" })).toMatchObject({ ok: true });
    expect((await b.bilhetes(ANA)).map((x) => [x.objetivo, x.de])).toEqual([["Praia linda", 2]]);
    expect(await d.conferir(BETO, 90)).toMatchObject({ valor: { esperado: 100 } });
    expect((await d.render(BETO, 5)).ok).toBe(false); // a sobra dos vizinhos não vale aqui
    const pote = (await bolinhasNoPote(CASAL, 500)).bolinhas;
    expect([pote.reduce((a, x) => a + x.valor, 0), pote.every((x) => x.dono === 1)]).toEqual([100, true]); // a retirada dos vizinhos não leva nada daqui
    expect((await todasAsMarcas(VIZINHOS)).every((m) => m.lado === 1)).toBe(true);
    // Chegar ao fim do próprio caminho não abre os bilhetes de quem ainda não chegou.
    await j.definirObjetivo(CASAL, { nome: "Praia linda", valor: 100, novo: false });
    for (const x of deles.lacrado.bilhetes) await b.abrirBilhete(ANA, String(x.id));
    // Nem as novidades se misturam: quem está com a tela aberta não recarrega por causa dos outros.
    await j.provocar(ANA, "vai perder"); await d.conferir(BETO, 105); await d.render(BETO, 5);
    await d.retirar(BETO, { valor: 10, motivo: "pão", doObjetivo: false });
    await definirMarca(ANA.id, (await cartelaAtual(ANA.id))!.bolinhas[0].id, false);
    await transacao((c) => porNoCasal(c, null, { nome: "zeca", login: "zeca", senhaHash: "x" }));
    expect(await versao(VIZINHOS)).toBe(novidadesDeLa);
    // Um casal no meio de uma gravação não segura o outro.
    await transacao(async (c) => {
      await travarCasal(c, VIZINHOS);
      expect((await d.retirar(ANA, { valor: 5, motivo: "pão", doObjetivo: false })).ok).toBe(true);
    });
  });
  it("casais: no máximo duas pessoas, uma em cada lado, mesmo entrando juntas", async () => {
    const entrar = (casal: number | null, login: string) => transacao((c) => porNoCasal(c, casal, { nome: login, login, senhaHash: "x" }));
    const eva = (await entrar(null, "eva"))!;
    expect([eva.lado, await parceiroDe(eva.id)]).toEqual([1, null]);
    const r = await Promise.all(["fabio", "gui", "hugo"].map((n) => entrar(eva.casal, n)));
    expect(r.filter(Boolean)).toMatchObject([{ casal: eva.casal, lado: 2 }]);
    expect(await entrar(VIZINHOS, "ivo")).toBeNull();
    // O banco recusa sozinho uma linha assinada por gente de outro casal.
    await expect(banco().query("insert into apostas (mes, premio, usuario_id, casal_id) values ('2026-01', 'x', $1, $2)", [ANA.id, VIZINHOS])).rejects.toThrow(/apostas_usuario_id_fkey/);
  });

  it("divisão: com os dois, só vale quando o outro aceita", async () => {
    const ana = { ...ANA, lado: 1 as const }, beto = { ...BETO, lado: 2 as const };
    const como = async () => { const o = (await j.objetivoAtual(CASAL))!; return [o.parte1, o.proposta, o.propostaDe]; };
    expect((await proporDivisao(ana, 30)).ok).toBe(false); // ainda sem meta
    // Criar já com 30/70 não decide pelo outro.
    expect(await j.definirObjetivo(CASAL, { nome: "Casa", valor: 40000, novo: false, divisao: { lado: 1, minha: 30 } })).toEqual({ ok: true, valor: { propos: true } });
    expect(await como()).toEqual([50, 30, 1]);
    for (const p of [5, 95, 33, NaN]) expect((await proporDivisao(ana, p)).ok).toBe(false);
    expect((await responderDivisao(ana, true, 30)).ok).toBe(false); // ninguém aceita a própria proposta
    expect((await responderDivisao(beto, true, 40)).ok).toBe(false); // mudou enquanto ele olhava
    expect((await responderDivisao(beto, true, 30)).ok).toBe(true);
    expect(await como()).toEqual([30, null, null]);
    // A porcentagem é sempre a de quem pede: 60 para o Beto é 40 para a Ana.
    await proporDivisao(beto, 60);
    expect(await como()).toEqual([30, 40, 2]);
    expect((await responderDivisao(ana, false, 40)).ok).toBe(true);
    expect(await como()).toEqual([30, null, null]);
    // Propor o mesmo que o outro já propôs é aceitar.
    await proporDivisao(ana, 45);
    expect(await proporDivisao(beto, 55)).toEqual({ ok: true, valor: { valeu: true, mudou: true } });
    expect(await como()).toEqual([45, null, null]);
    // Editar a meta não mexe na divisão, e quem sai leva o acordo junto.
    await j.definirObjetivo(CASAL, { nome: "Casa nova", valor: 50000, novo: false, divisao: { lado: 1, minha: 80 } });
    expect(await como()).toEqual([45, null, null]);
    expect((await apagarConta(BETO, "senha-boa-1")).ok).toBe(true);
    expect(await como()).toEqual([50, null, null]);
    expect(await proporDivisao(ana, 70)).toEqual({ ok: true, valor: { valeu: true, mudou: true } }); // sozinha, vale na hora
  });
  it("divisão: o ranking mede a própria parte, e mês encerrado não muda", async () => {
    const reguas = async () => (await todasAsMarcas(CASAL)).map((m) => m.meta);
    await encher(ANA.id, 100);
    await banco().query("update bolinhas set marcada_em = now() - interval '40 days' where cartela_id in (select id from cartelas where usuario_id = $1)", [ANA.id]);
    await encher(BETO.id, 200);
    expect(new Set(await reguas())).toEqual(new Set([100, 200])); // sem meta do casal, vale a cartela
    await j.definirObjetivo(CASAL, { nome: "Casa", valor: 1000, novo: false });
    expect(new Set(await reguas())).toEqual(new Set([100, 500]));
    await proporDivisao({ ...ANA, lado: 1 }, 30);
    await responderDivisao({ ...BETO, lado: 2 }, true, 30);
    expect(new Set(await reguas())).toEqual(new Set([100, 700]));
    const ultima = (await cartelaAtual(BETO.id))!.bolinhas[0].id;
    await definirMarca(BETO.id, ultima, false); await definirMarca(BETO.id, ultima, true);
    expect(new Set(await reguas())).toEqual(new Set([100, 700]));
  });

  it("meta pessoal: cartelas em etapas, sem tocar no que é do casal", async () => {
    const marcarTudo = async () => expect(await marcarPessoal(ANA.id, (await metaPessoal(ANA.id))!.bolinhas.map((x) => x.id), true)).toBe(true);
    const soma = async () => (await metaPessoal(ANA.id))!.bolinhas.reduce((a, x) => a + x.valor, 0);
    for (const ruim of [{ nome: " ", valor: 200 }, { nome: "x".repeat(41), valor: 200 }, { nome: "Curso", valor: 99 }, { nome: "Curso", valor: 1_000_000 }, { nome: "Curso", valor: 203 }, { nome: "Curso", valor: NaN }])
      expect((await criarMetaPessoal(ANA.id, ruim)).ok).toBe(false);
    const antes = await versao(CASAL);
    const duas = await Promise.all([1, 2].map(() => criarMetaPessoal(ANA.id, { nome: " Carro ", valor: 25000 })));
    expect(duas.filter((r) => r.ok)).toHaveLength(1); // uma de cada vez
    expect([await soma(), (await metaPessoal(ANA.id))!.nome]).toEqual([20000, "Carro"]);
    expect((await proximaEtapa(ANA.id)).ok).toBe(false);
    await marcarTudo();
    expect((await terminarMetaPessoal(ANA.id)).ok).toBe(false);
    expect((await Promise.all([proximaEtapa(ANA.id), proximaEtapa(ANA.id)])).filter((r) => r.ok)).toHaveLength(1);
    expect([await soma(), (await metaPessoal(ANA.id))!.etapa, (await metaPessoal(ANA.id))!.guardado]).toEqual([5000, 2, 20000]);
    // Mudar o valor mantém o que já foi marcado.
    const umas = (await metaPessoal(ANA.id))!.bolinhas.slice(0, 3);
    await marcarPessoal(ANA.id, umas.map((x) => x.id), true);
    const guardado = 20000 + umas.reduce((a, x) => a + x.valor, 0);
    expect((await mudarMetaPessoal(ANA.id, { nome: "Carro", valor: 20000 })).ok).toBe(false);
    expect((await mudarMetaPessoal(ANA.id, { nome: "Carro usado", valor: 22000 })).ok).toBe(true);
    expect([(await metaPessoal(ANA.id))!.guardado, await soma()]).toEqual([guardado, 2000]);
    await marcarTudo();
    expect((await terminarMetaPessoal(ANA.id)).ok).toBe(true);
    expect([await metaPessoal(ANA.id), (await metasFeitas(ANA.id)).map((m) => m.nome)]).toEqual([null, ["Carro usado"]]);
    // Nada disso apareceu para o casal: nem marca, nem pote, nem sinal de mudança.
    expect([await versao(CASAL), await todasAsMarcas(CASAL), await metaPessoal(BETO.id), await metasFeitas(BETO.id)]).toEqual([antes, [], null, []]);
  });
  it("meta pessoal: ninguém mais lê, marca, apaga ou baixa", async () => {
    await criarMetaPessoal(ANA.id, { nome: "Surpresa do Beto", valor: 300 });
    const dela = (await metaPessoal(ANA.id))!, umas = dela.bolinhas.map((x) => x.id);
    await criarMetaPessoal(BETO.id, { nome: "Tênis", valor: 300 });
    expect([await marcarPessoal(BETO.id, [umas[0]], true), await marcarPessoal(ANA.id, [umas[0], "999999"], true), await marcarPessoal(ANA.id, [], true)]).toEqual([false, false, false]);
    await apagarMetaPessoal(BETO.id, dela.id); await apagarMetaPessoal(BETO.id, "1 or 1=1");
    expect(await metaPessoal(ANA.id)).toEqual(dela);
    await marcarPessoal(ANA.id, umas, true);
    // A cópia do casal, que os dois baixam, não traz; a da própria pessoa traz.
    expect(strFromU8(unzipSync((await montarCopia({ casal: CASAL, planilha: new Uint8Array() })).zip)["dados.json"])).not.toMatch(/Surpresa do Beto|Tênis/);
    const deQuem = async (id: number) => Object.values(unzipSync(await meusDados(id))).map((x) => strFromU8(x)).join();
    expect([/Surpresa do Beto/.test(await deQuem(ANA.id)), /Surpresa do Beto/.test(await deQuem(BETO.id))]).toEqual([true, false]);
    expect((await apagarConta(ANA, "senha-boa-1")).ok).toBe(true);
    expect((await banco().query("select 1 from metas_pessoais where usuario_id = $1", [ANA.id])).rowCount).toBe(0);
    expect((await metaPessoal(BETO.id))?.nome).toBe("Tênis");
  });

  it("objetivo: valida, mantém a foto e só recomeça depois de alcançado", async () => {
    const base = { nome: " Praia ", valor: 100, novo: false };
    expect((await j.definirObjetivo(CASAL, { ...base, nome: " " })).ok).toBe(false);
    expect((await j.definirObjetivo(CASAL, { ...base, valor: 99 })).ok).toBe(false);
    expect((await j.definirObjetivo(CASAL, { ...base, valor: NaN })).ok).toBe(false);
    expect((await j.definirObjetivo(CASAL, { ...base, foto: Buffer.from("<svg>") })).ok).toBe(false);
    expect((await j.definirObjetivo(CASAL, { ...base, foto: jpeg })).ok).toBe(true);
    await j.definirObjetivo(CASAL, { nome: "Serra", valor: 200, novo: true }); // ainda não alcançado: só edita
    const o = (await j.objetivoAtual(CASAL))!;
    expect(o).toMatchObject({ nome: "Serra", valor: 200, base: 0 });
    expect((await j.fotoDoObjetivo(CASAL))!.foto).toEqual(jpeg);
    await encher(ANA.id, 200);
    await j.definirObjetivo(CASAL, { nome: "Sofá", valor: 500, novo: true });
    expect(await j.objetivoAtual(CASAL)).toEqual({ nome: "Sofá", valor: 500, base: 200, foto: null, prazo: null, parte1: 50, proposta: null, propostaDe: null });
  });
  it("aposta: uma por mês, sem repetir aviso, e limpa o texto", async () => {
    expect(await j.apostar(ANA, "Quem perder  paga o jantar.")).toEqual({ ok: true, valor: { mudou: true, premio: "paga o jantar" } });
    expect(await j.apostar(BETO, "paga o jantar")).toMatchObject({ valor: { mudou: false } });
    expect((await j.apostar(ANA, "x".repeat(81))).ok).toBe(false);
    const a = [...(await j.apostas(CASAL)).values()];
    expect(a).toHaveLength(1);
    expect(a[0].lado).toBe(1);
  });
  it("provocação: cinco por dia mesmo com toques juntos, e só quem recebeu marca como vista", async () => {
    const antes = await versao(CASAL);
    const r = await Promise.all(Array.from({ length: 8 }, (_, i) => j.provocar(ANA, `oi ${i}`)));
    expect(r.filter((x) => x.ok)).toHaveLength(5);
    expect(await versao(CASAL)).not.toBe(antes);
    const [p] = await j.naoVistas(BETO);
    expect(await j.naoVistas(ANA)).toEqual([]);
    await j.verProvocacao(ANA, p.id);
    expect(await j.naoVistas(BETO)).toHaveLength(5);
    await j.verProvocacao(BETO, p.id);
    expect(await j.naoVistas(BETO)).toHaveLength(4);
    expect((await j.minhasProvocacoes(ANA.id)).restam).toBe(0);
    await banco().query("update provocacoes set criada_em = now() - interval '1 day' where de = $1", [ANA.id]);
    expect((await j.minhasProvocacoes(ANA.id)).restam).toBe(5);
  });
  it("resultado do mês aparece uma vez para cada um, se os dois já jogavam", async () => {
    const mes = "2026-10";
    expect(await j.faltaVerMes(ANA.id, mes)).toBe(false);
    await banco().query("update usuarios set criado_em = '2026-10-05' where casal_id = $1", [CASAL]);
    expect(await j.faltaVerMes(ANA.id, mes)).toBe(true);
    await j.verMes(ANA.id, mes);
    await j.verMes(ANA.id, "2999-01"); // mês que ainda não acabou
    expect(await j.faltaVerMes(ANA.id, mes)).toBe(false);
    expect(await j.faltaVerMes(ANA.id, "2026-11")).toBe(true);
    expect(await j.faltaVerMes(BETO.id, mes)).toBe(true);
  });
  it("lembrete: na hora, uma vez, e não para quem já guardou", async () => {
    const as = (t: string) => j.lembretesDaHora(new Date(`${t}-03:00`)).then((r) => r.map((u) => u.id));
    await banco().query("insert into lembretes values ($1, 'mes', 31, 19), ($2, 'semana', 1, 9)", [ANA.id, BETO.id]);
    expect(await as("2027-02-28T18:59:00")).toEqual([]);
    expect(await as("2027-02-27T19:05:00")).toEqual([]);
    expect((await Promise.all([as("2027-02-28T19:05:00"), as("2027-02-28T19:05:00")])).flat()).toEqual([ANA.id]);
    expect(await as("2027-03-01T09:10:00")).toEqual([BETO.id]); // segunda-feira
    expect(await as("2027-03-01T10:10:00")).toEqual([]);
    expect(await as("2027-03-31T23:30:00")).toEqual([]); // tarde demais: não acorda ninguém
    await criarCartela(BETO.id, 100);
    await banco().query("update bolinhas set marcada_em = '2027-03-08T01:00:00-03:00' where posicao = 1 and cartela_id = $1", [(await cartelaAtual(BETO.id))!.id]);
    expect(await as("2027-03-08T09:10:00")).toEqual([]);
    for (const l of [{ tipo: "semana", dia: 5, hora: 9 }, { tipo: "dia", dia: null, hora: 22 }] as const) {
      await j.definirLembrete(ANA.id, l);
      expect(await j.lembreteDe(ANA.id)).toEqual(l);
    }
    await j.definirLembrete(ANA.id, null);
    expect(await j.lembreteDe(ANA.id)).toBeNull();
  });
  it("código de recuperação: pede a senha, serve uma vez e fecha as sessões", async () => {
    expect((await criarRecuperacao(ANA.id, "errada")).ok).toBe(false);
    const velho = await criarRecuperacao(ANA.id, "senha-boa-1");
    const novo = await criarRecuperacao(ANA.id, "senha-boa-1");
    if (!velho.ok || !novo.ok) throw new Error();
    const { token } = await abrirSessao(ANA.id);
    const troca = (codigo: string, login = "ana") => trocarSenha({ login, codigo, senha: "outra-senha-longa", confirmaSenha: "outra-senha-longa" });
    expect((await troca(velho.valor)).ok).toBe(false);
    expect((await troca(novo.valor, "beto")).ok).toBe(false);
    expect((await troca("", "beto")).ok).toBe(false);
    expect((await troca(` ${novo.valor.toLowerCase().replaceAll("-", " ")} `, "Ana")).ok).toBe(true);
    expect((await troca(novo.valor)).ok).toBe(false);
    expect(await usuarioDaSessao(token)).toBeNull();
    expect((await dadosDaConta(ANA.id)).temCodigo).toBe(false);
    expect((await autenticar("ana", "outra-senha-longa", REDE)).ok).toBe(true);
    expect((await autenticar("ana", "senha-boa-1", REDE)).ok).toBe(false);
  });
  it("troféus: ergue uma vez, e desmarcar devolve só o que deixou de valer", async () => {
    await encher(ANA.id, 100);
    await j.erguerTrofeus(ANA.id, ["primeira", "completa", "inventado"]);
    await j.erguerTrofeus(ANA.id, ["primeira"]);
    await j.devolverTrofeus(CASAL);
    expect([...(await j.trofeusErguidos(ANA.id))].sort()).toEqual(["completa", "primeira"]);
    await definirMarca(ANA.id, (await cartelaAtual(ANA.id))!.bolinhas[0].id, false);
    await j.devolverTrofeus(CASAL);
    expect([...(await j.trofeusErguidos(ANA.id))]).toEqual(["primeira"]);
    expect((await j.trofeusErguidos(BETO.id)).size).toBe(0);
  });
  it("retirada: não passa do que há, leva as bolinhas mais antigas e pode ser desfeita", async () => {
    const tirar = (valor: number, doObjetivo = false, motivo = " Passagens  de ônibus ") => d.retirar(ANA, { valor, motivo, doObjetivo });
    expect((await tirar(10)).ok).toBe(false);
    await encher(ANA.id, 200);
    const antes = await versao(CASAL);
    for (const r of [tirar(201), tirar(0), tirar(1.5), tirar(NaN), tirar(10, false, " "), tirar(10, false, "x".repeat(61))]) expect((await r).ok).toBe(false);
    expect((await Promise.all([tirar(120), tirar(120)])).filter((r) => r.ok)).toHaveLength(1);
    expect(await versao(CASAL)).not.toBe(antes);
    const [r] = await d.retiradas(CASAL);
    expect(r).toMatchObject({ lado: 1, valor: 120, motivo: "Passagens de ônibus", doObjetivo: false });
    const pote = await bolinhasNoPote(CASAL, 500);
    const soma = pote.bolinhas.reduce((a, b) => a + b.valor, 0);
    expect(soma).toBeGreaterThanOrEqual(80);
    expect(soma).toBeLessThan(180);
    expect(pote.quantas).toBe(pote.bolinhas.length);
    expect((await todasAsMarcas(CASAL)).reduce((a, m) => a + m.valor, 0)).toBe(200);
    await d.desfazerRetirada(CASAL, "x' or 1=1");
    expect(await d.retiradas(CASAL)).toHaveLength(1);
    await d.desfazerRetirada(CASAL, r.id);
    expect(await d.retiradas(CASAL)).toEqual([]);
  });
  it("o próximo objetivo só começa se o dinheiro do atual não saiu para outra coisa", async () => {
    await encher(ANA.id, 200);
    await d.retirar(ANA, { valor: 50, motivo: "antes do objetivo", doObjetivo: true });
    expect((await d.retiradas(CASAL))[0].doObjetivo).toBe(false); // ainda não havia objetivo
    const praia = { nome: "Praia", valor: 150, novo: false };
    await j.definirObjetivo(CASAL, praia);
    await d.retirar(BETO, { valor: 10, motivo: "pizza", doObjetivo: false });
    await j.definirObjetivo(CASAL, { nome: "Sofá", valor: 500, novo: true });
    expect((await j.objetivoAtual(CASAL))!.base).toBe(0);
    await d.desfazerRetirada(CASAL, (await d.retiradas(CASAL))[1].id);
    await j.definirObjetivo(CASAL, praia);
    await d.retirar(BETO, { valor: 150, motivo: "hotel", doObjetivo: true });
    await j.definirObjetivo(CASAL, { nome: "Sofá", valor: 500, novo: true });
    expect((await j.objetivoAtual(CASAL))!.base).toBe(150);
  });
  it("conferência guarda o que havia e o que se esperava", async () => {
    await encher(ANA.id, 200);
    await d.retirar(ANA, { valor: 50, motivo: "pizza", doObjetivo: false });
    const antes = await versao(CASAL);
    expect(await d.conferir(BETO, 130)).toEqual({ ok: true, valor: { valor: 130, esperado: 150 } });
    expect(await versao(CASAL)).not.toBe(antes);
    for (const v of [-1, 1.5, NaN, 1_000_000]) expect((await d.conferir(BETO, v)).ok).toBe(false);
    expect(await d.conferencias(CASAL)).toMatchObject([{ lado: 2, valor: 130, esperado: 150 }]);
  });
  it("fotos do caminho: só onde já chegaram, no objetivo certo, e o álbum antigo fica", async () => {
    const foto = Buffer.from("ffd8ff01", "hex"), outra = Buffer.from("ffd8ff02", "hex");
    const ok = async (base: number, parte: number, f: Buffer | undefined, frase = "") => (await guardarMarco(ANA, { base, parte, foto: f, frase })).ok;
    expect(await ok(0, 25, foto)).toBe(false); // sem objetivo
    await j.definirObjetivo(CASAL, { nome: "Praia", valor: 200, novo: false });
    expect(await ok(0, 25, foto)).toBe(false); // ainda não chegaram
    await encher(ANA.id, 100);
    expect([await ok(0, 25, foto, "começo"), await ok(0, 50, foto), await ok(0, 75, foto), await ok(0, 30, foto), await ok(5, 25, foto)]).toEqual([true, true, false, false, false]);
    expect([await ok(0, 25, Buffer.from("png")), await ok(0, 25, undefined, "x".repeat(81))]).toEqual([false, false]);
    const antes = await versao(CASAL);
    expect(await guardarMarco(BETO, { base: 0, parte: 25, frase: "só a frase" })).toEqual({ ok: true, valor: { novo: false } });
    expect(await versao(CASAL)).not.toBe(antes);
    expect((await marcos(CASAL))[0]).toMatchObject({ lado: 1, frase: "só a frase", objetivo: "Praia" });
    await guardarMarco(BETO, { base: 0, parte: 25, foto: outra, frase: "" });
    expect((await fotoDoMarco(CASAL, (await marcos(CASAL))[0].id))!.foto).toEqual(outra);
    await j.definirObjetivo(CASAL, { nome: "Praia em julho", valor: 100, novo: false });
    await j.definirObjetivo(CASAL, { nome: "Sofá", valor: 100, novo: true });
    expect((await marcos(CASAL)).map((m) => m.objetivo)).toEqual(["Praia em julho", "Praia em julho"]);
    expect(await ok(0, 100, foto)).toBe(false); // o álbum antigo não ganha mais fotos
    await tirarMarco(CASAL, (await marcos(CASAL))[0].id);
    expect(await marcos(CASAL)).toHaveLength(1);
    await verMarco(ANA.id, 100_025); await verMarco(ANA.id, 50); await verMarco(ANA.id, NaN);
    expect([await marcoVisto(ANA.id), await marcoVisto(BETO.id)]).toEqual([100_025, 0]);
  });
  it("comemoração do desafio não volta para trás", async () => {
    await d.verDesafio(ANA.id, 2970);
    await d.verDesafio(ANA.id, 2969);
    await d.verDesafio(ANA.id, NaN);
    expect([await d.desafioVisto(ANA.id), await d.desafioVisto(BETO.id)]).toEqual([2970, 0]);
  });
  it("cópia traz só o que está marcado, com o andamento da cartela", async () => {
    await encher(ANA.id, 100);
    await criarCartela(BETO.id, 100);
    expect((await historico(CASAL)).registros.reduce((a, h) => a + h.valor, 0)).toBe(100);
    expect((await todasAsMarcas(CASAL)).at(-1)!.parte).toBe(1);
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
