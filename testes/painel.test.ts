import { readFile, readdir } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { banco } from "@/lib/banco";
import { adiarAvaliacao, avaliacoes, avaliar, horaDeAvaliar, notas } from "@/lib/avaliacao";
import { ajudarAEntrar } from "@/lib/cadastro";
import { apagarConta, excluirPeloPainel, meusDados } from "@/lib/conta";
import { abrirSessao, hashDoToken } from "@/lib/contas";
import { convidarPeloPainel, entrarNoCasal } from "@/lib/convites";
import { novidades, versao } from "@/lib/cartelas";
import { montarCopia } from "@/lib/copias";
import { abrirAoEntrar, abrirPainel, donoDaSessao, fecharPainel } from "@/lib/dono";
import { mandar as enviarEmail, type Carta } from "@/lib/email";
import { emailFalhou } from "@/lib/falhas";
import { abrir, contar, guardarMensagem, listar, mudarSituacao, printDe, responder, videoDe, type Guardar } from "@/lib/mensagens";
import { ficha, pessoas, resumo, saude, tudoBem, uso } from "@/lib/numeros";
import { anotarErro, limparPainel, marcarPresenca } from "@/lib/presenca";
import { duracao, haQuanto, iniciais } from "@/lib/quando";
import { pessoa, SENHA } from "./pessoa";

const url = process.env.DATABASE_URL_TESTE ?? "";
const JPG = Buffer.from("ffd8ff00", "hex");
const base: Guardar = { usuarioId: null, email: null, tipo: "defeito", texto: "O botão sumiu", tela: "/nos-dois", codigo: null, aparelho: "iPhone", navegador: "x", fotos: [] };

describe.skipIf(!/_teste$/.test(url))("painel do dono", () => {
  let caixa: Carta[] = [];
  const mandar = async (c: Carta) => { caixa.push(c); return true; };
  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    for (const f of (await readdir("sql")).sort()) await banco().query(await readFile(`sql/${f}`, "utf8"));
  });
  beforeEach(async () => {
    caixa = [];
    await banco().query("truncate casais, usuarios, mensagens, envios, tentativas, erros restart identity cascade");
  });
  afterAll(() => banco().end());

  it("só o dono entra, e só depois da senha, neste aparelho", async () => {
    const ana = await pessoa("Ana", null), beto = await pessoa("Beto", null);
    const [a, outro, b] = [await abrirSessao(ana.id), await abrirSessao(ana.id), await abrirSessao(beto.id)].map((s) => s.token);
    expect(await donoDaSessao(a)).toBeNull(); // ninguém nasce dono
    await banco().query("update usuarios set dono = true where id = $1", [ana.id]);
    expect(await donoDaSessao(b)).toBeNull();
    expect((await abrirPainel(b, SENHA)).ok).toBe(false);
    expect((await donoDaSessao(a))?.aberto).toBe(false);
    expect((await abrirPainel(a, "errada")).ok).toBe(false);
    expect((await donoDaSessao(a))?.aberto).toBe(false);
    expect((await abrirPainel(a, SENHA)).ok).toBe(true);
    expect([(await donoDaSessao(a))?.aberto, (await donoDaSessao(outro))?.aberto]).toEqual([true, false]);
    await banco().query("update sessoes set painel_ate = now() - interval '1 second' where painel_ate is not null");
    expect((await donoDaSessao(a))?.aberto).toBe(false);
    await abrirPainel(a, SENHA);
    await fecharPainel(a);
    expect((await donoDaSessao(a))?.aberto).toBe(false);
  });

  it("nada no site dá acesso ao painel: só se marca à mão, no banco", async () => {
    const arquivos = (await readdir("src", { recursive: true })).filter((f) => /\.tsx?$/.test(f));
    const textos = await Promise.all(arquivos.map((f) => readFile(`src/${f}`, "utf8")));
    const grava = /(?:update usuarios\b[^`"]*\bset\b[^`"]*\bdono\s*=)|(?:insert into usuarios\s*\([^)]*\bdono\b)/i;
    expect(grava.test("update usuarios set nome = $1, dono = true")).toBe(true);
    expect(arquivos.filter((_, i) => grava.test(textos[i]))).toEqual([]);
  });

  it("a mensagem chega, é respondida por e-mail e muda de lugar", async () => {
    const ana = await pessoa("Ana", null, { email: "ana@exemplo.com" });
    const id = await guardarMensagem({ ...base, usuarioId: ana.id, texto: "O botão 100% sumiu", fotos: [JPG, JPG] });
    expect((await listar({ situacao: "nova" }))[0]).toMatchObject({ id, nome: "Ana", anexos: 2 });
    expect((await listar({ situacao: "nova" }))[0].dias).toHaveLength(14);
    expect([(await listar({ situacao: "nova", tipo: "ideia" })).length, (await listar({ situacao: "nova", busca: "100% SUM" })).length, (await listar({ situacao: "nova", busca: "_" })).length]).toEqual([0, 1, 0]);
    expect([(await printDe(id, "1"))?.foto?.length, await printDe(id, "2"), await printDe("1 or 1=1", "0")]).toEqual([4, null, null]);

    expect(await responder(id, "  ", mandar)).toBeTruthy();
    expect(await responder(id, "x", async () => false)).toContain("não saiu");
    expect((await abrir(id))).toMatchObject({ situacao: "nova", respostas: [] }); // não saiu, não conta como respondida
    expect(await responder(id, "Já arrumamos.\n\nObrigado!", mandar)).toBeNull();
    expect(caixa[0]).toMatchObject({ para: "ana@exemplo.com", linhas: ["Oi, Ana!", "Já arrumamos.", "Obrigado!", expect.any(String), "Você escreveu: “O botão 100% sumiu”"] });
    expect(await abrir(id)).toMatchObject({ situacao: "respondida", respostas: [{ texto: "Já arrumamos.\n\nObrigado!" }] });
    expect(await contar()).toMatchObject({ nova: 0, respondida: 1, mes: 1, mesRespondidas: 1, telas: [{ tela: "/nos-dois", n: 1 }] });
    expect(await mudarSituacao(id, "resolvida")).toBe(true);
    expect(await mudarSituacao(id, "outra" as never)).toBe(false);
  });

  it("de fora: sem e-mail não há resposta, e o e-mail digitado não recebe de volta o que foi escrito", async () => {
    const sem = await guardarMensagem(base), com = await guardarMensagem({ ...base, texto: "propaganda", email: "alheio@exemplo.com" });
    expect(await responder(sem, "oi", mandar)).toContain("não deixou");
    expect(await responder(com, "oi", mandar)).toBeNull();
    expect(caixa[0].linhas.join()).not.toContain("propaganda");
    expect((await abrir(com))?.conferido).toBe(false);
  });

  it("vídeo: guarda o caminho; se não der, avisa que ficou só no Gmail", async () => {
    const video = { tipo: "video/mp4", dados: Buffer.from("x") };
    const a = await guardarMensagem({ ...base, video }, async () => "mensagens/a.mp4"), b = await guardarMensagem({ ...base, video }, async () => { throw new Error("cheio"); });
    expect([await videoDe(a), await videoDe(b)]).toEqual(["mensagens/a.mp4", null]);
    expect([(await abrir(a))?.fora, (await abrir(b))?.fora]).toEqual([false, true]);
    await banco().query("update mensagens set criada_em = now() - interval '31 days' where id = $1", [a]);
    expect((await abrir(a))?.video).toBe(false); // o arquivo já venceu
  });

  it("presença: uma por dia, no máximo uma gravação por minuto", async () => {
    const ana = await pessoa("Ana", null);
    await pessoa("Beto", ana.casal);
    await pessoa("Caio", null);
    expect(await resumo()).toEqual({ agora: 0, hoje: 0, pessoas: 3, casais: 2, completos: 1, novas: 3, sozinhas: 1 });
    await marcarPresenca(ana.id);
    const visto = (await pessoas({ filtro: "agora" }))[0].visto;
    await marcarPresenca(ana.id);
    expect((await pessoas({ filtro: "agora" })).map((p) => [p.nome, p.comPar, p.visto])).toEqual([["Ana", true, visto]]);
    expect(await resumo()).toMatchObject({ agora: 1, hoje: 1 });
    expect((await pessoas({ filtro: "sozinhas" })).map((p) => p.nome)).toEqual(["Caio"]);
    const u = await uso();
    expect([u.dias.length, u.dias.at(-1)?.pessoas, u.total, u.antigas]).toEqual([30, 1, 2, 0]);
    await banco().query("update usuarios set visto_em = now() - interval '3 minutes', criado_em = now() - interval '8 days'");
    expect([(await resumo()).agora, (await uso()).voltaram]).toEqual([0, 3]);
  });

  it("prazos: some o que passou da hora", async () => {
    const ana = await pessoa("Ana", null);
    await banco().query("insert into presencas values (current_date - 91, $1), (current_date - 10, $1)", [ana.id]);
    await guardarMensagem(base);
    await banco().query("update mensagens set criada_em = now() - interval '13 months'");
    await limparPainel();
    expect((await banco().query("select (select count(*)::int from presencas) as p, (select count(*)::int from mensagens) as m")).rows[0]).toEqual({ p: 1, m: 0 });
  });

  it("a pessoa baixa o que é dela, some ao apagar a conta, e o par não vê nada disso", async () => {
    const ana = await pessoa("Ana", null, { email: "ana@exemplo.com" }), beto = await pessoa("Beto", ana.casal);
    await marcarPresenca(ana.id);
    const id = await guardarMensagem({ ...base, usuarioId: ana.id, texto: "segredo da Ana", fotos: [JPG] });
    await responder(id, "resposta", mandar);
    const meu = unzipSync(await meusDados(ana.id)), dela = strFromU8(meu["meus-dados.json"]);
    for (const t of ["segredo da Ana", "resposta", "dias_de_uso"]) expect(dela).toContain(t);
    expect(Object.keys(meu)).toContain(`fotos/mensagem-${id}-1.jpg`);
    expect(strFromU8(unzipSync(await meusDados(beto.id))["meus-dados.json"])).not.toContain("segredo da Ana");
    const doCasal = strFromU8(unzipSync((await montarCopia({ casal: ana.casal, planilha: new Uint8Array() })).zip)["dados.json"]);
    for (const t of ["segredo da Ana", "visto_em", "dono"]) expect(doCasal).not.toContain(t);
    expect((await apagarConta(ana, SENHA)).ok).toBe(true);
    expect((await banco().query("select (select count(*)::int from presencas) + (select count(*)::int from mensagens) + (select count(*)::int from mensagens_prints) + (select count(*)::int from respostas) as n")).rows[0].n).toBe(0);
  });

  it("avaliação: pergunta depois de uma semana de uso, e no máximo duas vezes", async () => {
    const ana = await pessoa("Ana", null);
    const envelhecer = (dias: number) => banco().query("update usuarios set criado_em = criado_em - make_interval(days => $2), avaliar_apos = avaliar_apos - make_interval(days => $2) where id = $1", [ana.id, dias]);
    await envelhecer(8);
    expect(await horaDeAvaliar(ana.id)).toBe(false); // nunca marcou uma bolinha
    const { rows: [c] } = await banco().query("insert into cartelas (usuario_id, numero, meta) values ($1, 1, 1000) returning id", [ana.id]);
    await banco().query("insert into bolinhas (cartela_id, posicao, valor, marcada_em) values ($1, 0, 5, now())", [c.id]);
    expect(await horaDeAvaliar(ana.id)).toBe(true);
    await banco().query("update usuarios set criado_em = now() - interval '6 days' where id = $1", [ana.id]);
    expect(await horaDeAvaliar(ana.id)).toBe(false);
    await envelhecer(2);
    await adiarAvaliacao(ana.id);
    await adiarAvaliacao(ana.id); // dois toques valem um
    expect(await horaDeAvaliar(ana.id)).toBe(false);
    await envelhecer(31);
    expect(await horaDeAvaliar(ana.id)).toBe(true);
    await adiarAvaliacao(ana.id);
    await envelhecer(4000);
    expect(await horaDeAvaliar(ana.id)).toBe(false);
  });

  it("avaliação: vai para o painel, pode ser respondida e só a última nota conta", async () => {
    const ana = await pessoa("Ana", null, { email: "ana@exemplo.com" }), beto = await pessoa("Beto", ana.casal);
    const a = { nota: 5, escolhas: ["disputa", "outra"], texto: "", aparelho: "iPhone", navegador: "x" };
    for (const nota of [0, 6, 2.5, NaN, "5" as never]) expect(await avaliar(ana.id, { ...a, nota })).toBeTruthy();
    expect((await notas()).media).toBeNull();
    expect(await avaliar(ana.id, a)).toBeNull();
    expect(await horaDeAvaliar(ana.id)).toBe(false);
    expect([(await contar()).nova, (await contar()).mes]).toEqual([0, 0]); // boa e sem comentário não pede resposta
    expect(await avaliar(ana.id, { ...a, nota: 3, texto: "Falta um lembrete por semana" })).toBeNull();
    expect(await avaliar(beto.id, { ...a, nota: 4 })).toBeNull();
    expect(await notas()).toMatchObject({ media: 3.5, total: 2, por: [0, 1, 1, 0, 0], gostam: [{ assunto: "disputa", n: 1 }], melhorar: [{ assunto: "disputa", n: 1 }] });
    expect((await avaliacoes(null)).map((x) => [x.nome, x.nota])).toEqual([["Beto", 4], ["Ana", 3], ["Ana", 5]]);
    const [m] = await listar({ situacao: "nova", tipo: "avaliacao" });
    expect(await responder(m.id, "Boa ideia!", mandar)).toBeNull();
    expect(caixa[0].linhas).toContain("Sua avaliação: 3 de 5 estrelas.");
    expect((await avaliacoes(3))[0].respondida).toBe(true);
    expect((await contar()).telas).toEqual([]);
    expect(strFromU8(unzipSync(await meusDados(ana.id))["meus-dados.json"])).toContain("lembrete por semana");
    const doCasal = strFromU8(unzipSync((await montarCopia({ casal: ana.casal, planilha: new Uint8Array() })).zip)["dados.json"]);
    for (const t of ["lembrete por semana", "avaliar_apos"]) expect(doCasal).not.toContain(t);
  });

  it("novidades: numa ida só ao banco, diz a versão, se falta anotar a presença e se a sessão acabou", async () => {
    const ana = await pessoa("Ana", null), { token } = await abrirSessao(ana.id);
    const antes = await novidades(token);
    expect(antes).toEqual({ id: ana.id, versao: await versao(ana.casal), presenca: true });
    await marcarPresenca(ana.id);
    expect((await novidades(token))!.presenca).toBe(false);
    await pessoa("Beto", ana.casal);
    expect((await novidades(token))!.versao).not.toBe(antes!.versao);
    await banco().query("update sessoes set expira_em = now()");
    expect([await novidades(token), await novidades("outro")]).toEqual([null, null]);
  });

  it("saúde: conta erros iguais juntos e avisa quando algo para", async () => {
    await anotarErro("123", "/ranking");
    await anotarErro("123", "/ranking");
    const s = await saude();
    expect(s.erros).toMatchObject([{ codigo: "123", rota: "/ranking", vezes: 2 }]);
    expect(tudoBem(s).erros).toBe(false);
    const agora = Date.now(), ha = (h: number) => new Date(agora - h * 3_600_000);
    expect(tudoBem({ copia: ha(20), sinal: ha(5), errosNoDia: 0, emails: 10, limite: 450, emailFalhou: null }, agora)).toEqual({ copia: true, sinal: true, erros: true, emails: true });
    expect(tudoBem({ copia: null, sinal: ha(10), errosNoDia: 0, emails: 400, limite: 450, emailFalhou: null }, agora)).toEqual({ copia: false, sinal: false, erros: true, emails: false });
  });

  it("entrar pela porta do painel já abre; quem não é dono continua de fora", async () => {
    const ana = await pessoa("Ana", null), beto = await pessoa("Beto", null);
    await banco().query("update usuarios set dono = true where id = $1", [ana.id]);
    const [a, b] = [(await abrirSessao(ana.id)).token, (await abrirSessao(beto.id)).token];
    await abrirAoEntrar(a);
    await abrirAoEntrar(b);
    expect((await donoDaSessao(a))?.aberto).toBe(true);
    expect(await donoDaSessao(b)).toBeNull();
    expect((await banco().query("select count(*)::int as n from sessoes where painel_ate is not null")).rows[0].n).toBe(1);
  });

  it("excluir: o casal inteiro ou só uma pessoa, com o nome certo, e nunca quem cuida do Juntô", async () => {
    const ana = await pessoa("Ána", null, { email: "ana@exemplo.com" }), beto = await pessoa("Beto", ana.casal, { email: "beto@exemplo.com" });
    const caio = await pessoa("Caio", null, { email: "caio@exemplo.com" }), duda = await pessoa("Duda", caio.casal, { email: "duda@exemplo.com" }), eva = await pessoa("Eva", null);
    for (const p of [ana, beto, caio, duda, eva]) {
      const { rows: [c] } = await banco().query("insert into cartelas (usuario_id, numero, meta) values ($1, 1, 1000) returning id", [p.id]);
      await banco().query("insert into bolinhas (cartela_id, posicao, valor, marcada_em) values ($1, 0, 5, now())", [c.id]);
    }
    await convidarPeloPainel(eva.id, "par@exemplo.com", mandar);
    const vivos = async () => (await banco().query<{ nome: string }>("select nome from usuarios order by id")).rows.map((r) => r.nome);
    const casais = async () => (await banco().query("select id from casais")).rowCount;

    expect(await excluirPeloPainel(ana.id, true, "Beto")).toMatchObject({ ok: false });
    expect(await excluirPeloPainel(999, true, "x")).toMatchObject({ ok: false });
    await banco().query("update usuarios set dono = true where id = $1", [beto.id]);
    expect(await excluirPeloPainel(ana.id, true, "Ána")).toMatchObject({ ok: false }); // o par é dono
    expect(await excluirPeloPainel(beto.id, false, "Beto")).toMatchObject({ ok: false });
    expect(await vivos()).toEqual(["Ána", "Beto", "Caio", "Duda", "Eva"]);
    await banco().query("update usuarios set dono = false");

    expect(await excluirPeloPainel(ana.id, true, "  ana ")).toEqual({ ok: true, valor: { casal: ana.casal, nome: "Ána", emails: ["ana@exemplo.com", "beto@exemplo.com"], par: null } });
    expect([await vivos(), await casais()]).toEqual([["Caio", "Duda", "Eva"], 2]);
    expect(await excluirPeloPainel(duda.id, false, "duda")).toMatchObject({ ok: true, valor: { emails: ["duda@exemplo.com"], par: caio.id } });
    expect((await ficha(caio.id))?.par).toBeNull();
    expect((await banco().query("select count(*)::int as n from cartelas where usuario_id = $1", [caio.id])).rows[0].n).toBe(1); // o que é do par fica
    expect(await excluirPeloPainel(eva.id, true, "Eva")).toMatchObject({ ok: true, valor: { emails: [], par: null } });
    expect([await vivos(), await casais(), (await banco().query("select 1 from convites")).rowCount]).toEqual([["Caio"], 1, 0]);
  });

  it("convidar o par: vai em nome da pessoa, só junta com o aceite, e não mexe em quem já tem par", async () => {
    const ana = await pessoa("Ana", null, { email: "ana@exemplo.com" }), beto = await pessoa("Beto", null, { email: "beto@exemplo.com" });
    const caio = await pessoa("Caio", null, { email: "caio@exemplo.com" });
    await pessoa("Duda", caio.casal);
    for (const [quem, para] of [[ana, "ana@exemplo.com"], [ana, "caio@exemplo.com"], [caio, "beto@exemplo.com"], [ana, "torto"]] as const) expect(await convidarPeloPainel(quem.id, para, mandar)).toBeTruthy();
    expect(caixa).toHaveLength(0);
    expect(await convidarPeloPainel(ana.id, " Beto@Exemplo.com ", mandar)).toBeNull();
    expect(caixa[0]).toMatchObject({ para: "beto@exemplo.com", assunto: "Ana chamou você para o Juntô" });
    expect(await ficha(ana.id)).toMatchObject({ nome: "Ana", email: "ana@exemplo.com", comPar: false, par: null, convite: { email: "beto@exemplo.com" } });
    expect(await convidarPeloPainel(ana.id, "beto@exemplo.com", mandar)).toBeNull();
    const links = caixa.map((c) => /convite\/([\w-]+)/.exec(c.botao!.url)![1]);
    expect(links[0]).toBe(links[1]); // de novo é o mesmo link
    expect((await entrarNoCasal(beto, links[0])).ok).toBe(true);
    expect(await ficha(ana.id)).toMatchObject({ comPar: true, par: { id: beto.id, nome: "Beto", dono: false }, convite: null });
    expect(await ficha(999)).toBeNull();
  });

  it("ajuda para entrar: leva à tela da senha, sem código nem link secreto", async () => {
    const ana = await pessoa("Ana", null, { email: "ana@exemplo.com" }), beto = await pessoa("Beto", null);
    expect(await ajudarAEntrar(ana.id, mandar)).toBeNull();
    expect(caixa[0].codigo).toBeUndefined();
    expect(caixa[0]).toMatchObject({ para: "ana@exemplo.com", botao: { url: expect.stringMatching(/\/recuperar$/) } });
    expect(await ajudarAEntrar(beto.id, mandar)).toContain("não tem e-mail");
    expect(await ajudarAEntrar(ana.id, async () => false)).toBeTruthy();
    for (let i = 0; i < 3; i++) await ajudarAEntrar(ana.id, mandar);
    expect(await ajudarAEntrar(ana.id, mandar)).toContain("Espere uma hora");
  });

  it("e-mail que não sai: acende a saúde e avisa o dono uma vez por hora", async () => {
    const ana = await pessoa("Ana", null), { token } = await abrirSessao(ana.id);
    await banco().query("update usuarios set dono = true where id = $1", [ana.id]);
    await banco().query("insert into aparelhos (endpoint, sessao_hash, p256dh, auth) values ('https://a', $1, 'x', 'y')", [hashDoToken(token)]);
    const avisos: [number, string | undefined][] = [];
    const avisar = async (a: unknown[], t: { url?: string }) => { avisos.push([a.length, t.url]); return true; };
    await emailFalhou("EAUTH 534", avisar);
    await emailFalhou("EAUTH 534", avisar);
    expect(avisos).toEqual([[1, "/painel/saude"]]);
    const s = await saude();
    expect(s.erros).toMatchObject([{ codigo: "EAUTH 534", rota: "E-mail", vezes: 2 }]);
    expect(tudoBem(s)).toMatchObject({ erros: true, emails: false }); // o site não errou: o e-mail, sim
    await banco().query("update erros set ultimo_em = now() - interval '25 hours'");
    expect(tudoBem(await saude()).emails).toBe(true);
  });

  it("um servidor de e-mail fora do ar deixa a falha anotada", async () => {
    vi.stubEnv("EMAIL_SERVIDOR", "smtp://127.0.0.1:1");
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await enviarEmail({ para: "ana@exemplo.com", assunto: "x", linhas: ["x"] })).toBe(false);
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    expect((await saude()).erros).toMatchObject([{ rota: "E-mail", vezes: 1 }]);
  });
});

describe("datas do painel", () => {
  it("conta o dia no horário de São Paulo", () => {
    const agora = new Date("2026-12-28T04:00:00Z"); // 1h da manhã do dia 28
    expect(["2026-12-28T03:59:40Z", "2026-12-28T03:20:00Z", "2026-12-28T02:00:00Z", "2026-12-26T12:00:00Z"].map((d) => haQuanto(new Date(d), agora))).toEqual(["agora", "há 40 min", "ontem", "26 dez"]);
    expect([duracao(0.4), duracao(6.2), duracao(60)]).toEqual([{ n: "24", un: "min" }, { n: "6", un: "h" }, { n: "3", un: "dias" }]);
    expect([iniciais("Ana Clara Souza"), iniciais("Beto"), iniciais(null)]).toEqual(["AS", "B", "?"]);
  });
});
