import { readFile } from "node:fs/promises";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { banco } from "@/lib/banco";
import { faltaPasseio, marcarPasseio } from "../src/lib/passeio";
import { aceitarPeloEmail, confirmar, pedidoDe, pedirConta, pedirSenha, pedirTrocaDeEmail, reenviar } from "@/lib/cadastro";
import { cartelaAtual, criarCartela, definirMarca, todasAsMarcas, versao } from "@/lib/cartelas";
import { abrirSessao, autenticar, criarRecuperacao, dadosDaConta, mudarSenha, parceiroDe, trocarSenha, usuarioDaSessao, type Usuario } from "@/lib/contas";
import { cancelarConvite, convidarPorEmail, conviteDe, criarConvite, entrarNoCasal, lerConvite, lerConviteDoEmail } from "@/lib/convites";
import { aceitar, aceitou, apagarConta, mudarCor, mudarNome, versaoAceita } from "@/lib/conta";
import { MUDANCAS, mudancasDesde, VERSAO } from "@/lib/termos";
import { cabeMais, redeDe } from "@/lib/limites";
import type { Carta } from "@/lib/email";
import { relatar, type Relato } from "@/lib/relato";
import { definirObjetivo, objetivoAtual } from "@/lib/jogo";
import { pessoa, SENHA } from "./pessoa";
const REDE = "203.0.113.50";

const url = process.env.DATABASE_URL_TESTE ?? "";
const FORTE = "girassol na janela";

describe.skipIf(!/_teste$/.test(url))("cadastro no banco", () => {
  let caixa: Carta[] = [];
  const mandar = async (c: Carta) => { caixa.push(c); return true; };
  const codigo = () => caixa.at(-1)!.codigo!;
  const errado = () => String((Number(codigo()) + 1) % 1_000_000).padStart(6, "0");
  const pedir = (email: string, convite: string | null = null, nome = "Eva") =>
    pedirConta({ nome, sobrenome: "Souza", email, confirmaEmail: email, senha: FORTE, confirmaSenha: FORTE, convite, maior: "sim", aceite: "sim" }, mandar);
  const token = async (r: Promise<{ ok: boolean }>) => { const v = await r; if (!v.ok) throw new Error(JSON.stringify(v)); return (v as unknown as { valor: string }).valor; };
  const criar = async (email: string, convite: string | null = null, nome = "Eva"): Promise<Usuario> => {
    const r = await confirmar(await token(pedir(email, convite, nome)), codigo());
    if (!r.ok) throw new Error(r.erro);
    return r.valor.usuario;
  };
  const contas = async () => (await banco().query("select count(*)::int as n from usuarios")).rows[0].n;
  const passaUmMinuto = () => banco().query("update confirmacoes set enviado_em = enviado_em - interval '61 seconds'");
  const eu = (u: Usuario) => ({ id: u.id, casal: u.casal });

  beforeAll(async () => {
    process.env.DATABASE_URL = url;
    for (const f of ["001_inicial", "002_avisos", "003_jogo", "004_trofeus", "005_pote", "006_caminho", "007_cinco", "008_simples", "009_supabase", "010_casais", "011_cadastro", "012_abertura", "013_metas", "014_passeio", "015_cores", "016_painel", "017_avaliacoes", "018_versao", "019_copia_das_fotos", "020_ritmo"]) await banco().query(await readFile(`sql/${f}.sql`, "utf8"));
  });
  beforeEach(async () => {
    caixa = [];
    process.env.CADASTRO_ABERTO = "sim";
    await banco().query("truncate casais, usuarios, confirmacoes, envios, convites, tentativas restart identity cascade");
  });
  afterAll(() => banco().end());

  it("a conta só nasce com o código, que serve uma vez", async () => {
    const t = await token(pedir(" Eva@Exemplo.com "));
    expect([await contas(), caixa[0].para]).toEqual([0, "eva@exemplo.com"]);
    expect((await confirmar(t, errado())).ok).toBe(false);
    expect((await confirmar("outro-navegador", codigo())).ok).toBe(false);
    const juntos = await Promise.all([confirmar(t, codigo()), confirmar(t, ` ${codigo().slice(0, 3)} ${codigo().slice(3)} `)]);
    expect(juntos.filter((r) => r.ok)).toHaveLength(1);
    expect(await contas()).toBe(1);
    expect((await autenticar("EVA@exemplo.com", FORTE, REDE)).ok).toBe(true);
    // A senha pura não fica em lugar nenhum.
    expect(JSON.stringify((await banco().query("select * from usuarios")).rows)).not.toContain(FORTE);
  });
  it("termos: quem se cadastra já aceitou; conta antiga ou versão antiga aceita ao abrir", async () => {
    const eva = await criar("eva@exemplo.com"), velha = await pessoa("bia", null);
    expect([await aceitou(eva.id), await aceitou(velha.id)]).toEqual([true, false]);
    await aceitar(velha.id);
    expect(await aceitou(velha.id)).toBe(true);
    await banco().query("update usuarios set termos_versao = '2020-01-01' where id = $1", [eva.id]);
    expect([await aceitou(eva.id), await versaoAceita(eva.id)]).toEqual([false, "2020-01-01"]);
    // O aceite fica guardado: não pede de novo a cada entrada.
    await aceitar(eva.id);
    expect(await aceitou(eva.id)).toBe(true);
  });
  it("termos: toda versão nova conta o que mudou, e cada um lê só o que ainda não aceitou", () => {
    expect(MUDANCAS.at(-1)!.versao).toBe(VERSAO);
    expect(MUDANCAS.map((m) => m.versao)).toEqual(MUDANCAS.map((m) => m.versao).sort());
    expect([mudancasDesde(VERSAO).length, mudancasDesde(MUDANCAS.at(-2)!.versao).length, mudancasDesde("2026-12-27").length]).toEqual([0, 1, MUDANCAS.length]);
  });
  it("passeio: abre para conta nova, some ao terminar e pode ser refeito, só para a própria pessoa", async () => {
    const eva = await criar("eva@exemplo.com"), bia = await criar("bia@exemplo.com");
    expect(await faltaPasseio(eva.id)).toBe(true);
    await marcarPasseio(eva.id, true);
    expect([await faltaPasseio(eva.id), await faltaPasseio(bia.id)]).toEqual([false, true]);
    await marcarPasseio(eva.id, false);
    expect(await faltaPasseio(eva.id)).toBe(true);
  });
  it("contar um problema: chega ao Juntô com o contexto, sem aceitar lixo, e cada pessoa tem um limite", async () => {
    const eva = await criar("eva@exemplo.com"), quem = { id: eva.id, nome: "Eva", email: "eva@exemplo.com" };
    const r: Relato = { tipo: "defeito", fotos: [], texto: "  O botão sumiu\n\nna aba Troféus ", email: "outra@exemplo.com", tela: "/trofeus", codigo: "123@E1", medida: "414x848 app", navegador: "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)" };
    expect(await relatar(quem, r, mandar)).toBeNull();
    const c = caixa.at(-1)!, corpo = c.linhas.join("\n");
    // A resposta vai para o e-mail da conta, nunca para o que veio da tela.
    expect([c.assunto, c.responder, c.anexos]).toEqual(["[Não funciona] O botão sumiu na aba Troféus", "eva@exemplo.com", []]);
    for (const t of ["na aba Troféus", `conta ${eva.id}`, "/trofeus", "123@E1", "iPhone, tela de 414x848, aberto pelo ícone"]) expect(corpo).toContain(t);

    const antes = caixa.length, JPG = Buffer.from("ffd8ff00", "hex"), MP4 = Buffer.from("\0\0\0 ftypisom");
    for (const ruim of [{ texto: "  " }, { tipo: "toString" }, { texto: "a".repeat(2001) }, { fotos: [Buffer.from("<svg>")] }, { fotos: Array(5).fill(JPG) }, { video: { tipo: "video/mp4", dados: Buffer.from("<html> não é") } }, { video: { tipo: "text/html", dados: MP4 } }]) expect(await relatar(quem, { ...r, ...ruim }, mandar)).toBeTruthy();
    expect(await relatar(null, { ...r, email: "sem arroba" }, mandar)).toBeTruthy();
    expect(caixa.length).toBe(antes);

    // De fora, sem e-mail, e com um endereço de tela que traria o segredo de um convite.
    expect(await relatar(null, { ...r, email: "", tela: "/convite/segredo", codigo: "<b>", fotos: [JPG, JPG], video: { tipo: "video/quicktime", dados: MP4 } }, mandar)).toBeNull();
    const fora = caixa.at(-1)!;
    expect([fora.responder, fora.anexos?.map((a) => a.nome)]).toEqual([undefined, ["print-1.jpg", "print-2.jpg", "video.mov"]]);
    expect(fora.linhas.join()).not.toMatch(/segredo|<b>/);

    for (let i = 0; i < 4; i++) expect(await relatar(quem, r, mandar)).toBeNull();
    expect(await relatar(quem, r, mandar)).toContain("Já recebemos");
    expect(await relatar(null, r, async () => false)).toBeNull(); // o e-mail caiu, mas a mensagem ficou no painel
    expect((await banco().query("select count(*)::int as n from envios where para like '%relato%'")).rows[0].n).toBe(0);
  });
  it("contar um problema: acabaram os e-mails do dia, e a mensagem fica no painel", async () => {
    const eva = await criar("eva@exemplo.com"), quem = { id: eva.id, nome: "Eva", email: "eva@exemplo.com" }, antes = caixa.length;
    const r: Relato = { tipo: "ideia", fotos: [], texto: "Num dia cheio", email: "", tela: "/", codigo: "", medida: "", navegador: "" };
    await banco().query("insert into envios (para, de_verdade) select 'x' || i, true from generate_series(1, 350) i");
    expect(await relatar(quem, r, mandar)).toBeNull();
    expect([caixa.length, (await banco().query("select texto from mensagens where usuario_id = $1", [eva.id])).rows]).toEqual([antes, [{ texto: "Num dia cheio" }]]);
  });
  it("cor: cada um escolhe a sua, os dois nunca têm a mesma, e dá para voltar ao padrão", async () => {
    const eva = await criar("eva@exemplo.com"), solta = await criar("bia@exemplo.com");
    await banco().query("update usuarios set casal_id = $1, lado = 2 where id = $2", [eva.casal, solta.id]);
    expect(await mudarCor(eva.id, "rosa")).toBeNull();
    expect((await parceiroDe(solta.id))?.cor).toBe("rosa");
    expect(await mudarCor(solta.id, "rosa")).toContain("Escolha outra");
    const antes = await versao(eva.casal);
    expect(await mudarCor(solta.id, "azul")).toBeNull();
    expect(await versao(eva.casal)).not.toBe(antes); // a tela do outro percebe
    expect(await mudarCor(eva.id, null)).toBeNull();
    expect(await mudarCor(solta.id, "rosa")).toBeNull();
    expect(await mudarCor(eva.id, "}</style>" as never)).toContain("lista");
    expect((await parceiroDe(solta.id))?.cor).toBeNull();
  });
  it("entrada: a recusa é igual com conta, sem conta e com a conta bloqueada", async () => {
    await criar("eva@exemplo.com");
    const sem = await autenticar("ninguem@exemplo.com", "errada", REDE);
    for (let i = 0; i < 9; i++) expect(await autenticar("eva@exemplo.com", "errada", REDE)).toEqual(sem);
    expect(await autenticar("eva@exemplo.com", FORTE, REDE)).toEqual(sem); // bloqueada, nem a certa entra
    await banco().query("update tentativas set em = em - interval '6 minutes'");
    expect((await autenticar("eva@exemplo.com", FORTE, REDE)).ok).toBe(true);
    // Esqueci a senha: mesma resposta ao pedir, ao errar e ao pedir outro código.
    const passo = async (email: string) => {
      const p = await pedirSenha(email, REDE, mandar);
      if (!p.ok || !("valor" in p)) throw new Error("pedido");
      const dadas = await Promise.all(Array.from({ length: 6 }, () => confirmar(p.valor, "abc123456".replace(/\D/g, ""), { senha: "abacaxi com hortela", confirmaSenha: "abacaxi com hortela" })));
      await passaUmMinuto();
      const outro = await reenviar(p.valor, REDE, mandar);
      return JSON.stringify([dadas.map((x) => !x.ok && x.erro).sort(), outro.ok, typeof outro.entregar]);
    };
    expect(await passo("eva@exemplo.com")).toBe(await passo("ninguem@exemplo.com"));
  });
  it("o código vale 10 minutos, e outro código recomeça o prazo", async () => {
    const t = await token(pedir("eva@exemplo.com"));
    const faltam = async () => Math.round((await banco().query("select extract(epoch from expira_em - now())::float as s from confirmacoes")).rows[0].s / 60);
    expect(await faltam()).toBe(10);
    await banco().query("update confirmacoes set expira_em = now() + interval '1 minute'");
    await passaUmMinuto();
    expect([(await reenviar(t, REDE, mandar)).ok, await faltam()]).toEqual([true, 10]);
  });
  it("trocar a senha: pede a atual, sai dos outros aparelhos e mata códigos pedidos antes", async () => {
    const eva = await criar("eva@exemplo.com"), nova = "abacaxi com hortela";
    const [aqui, outro] = [await abrirSessao(eva.id), await abrirSessao(eva.id)];
    const mudar = (senhaAtual: string, senha = nova) => mudarSenha(eva.id, { senhaAtual, senha, confirmaSenha: senha }, aqui.token);
    expect(await mudar("errada")).toMatchObject({ ok: false, campo: "senhaAtual" });
    expect([await mudar(FORTE, "12345678"), await mudar(FORTE, FORTE)]).toMatchObject([{ campo: "senha" }, { campo: "senha" }]);
    await pedirSenha("eva@exemplo.com", REDE, mandar);
    expect(await mudar(FORTE)).toEqual({ ok: true, valor: { email: "eva@exemplo.com" } });
    expect([(await usuarioDaSessao(aqui.token))?.id, await usuarioDaSessao(outro.token), (await banco().query("select 1 from confirmacoes")).rowCount]).toEqual([eva.id, null, 0]);
    expect([(await autenticar("eva@exemplo.com", FORTE, REDE)).ok, (await autenticar("eva@exemplo.com", nova, REDE)).ok]).toEqual([false, true]);
  });
  it("recuperar a conta com o código: a troca de e-mail que outra pessoa pediu deixa de valer", async () => {
    const eva = await criar("eva@exemplo.com"), nova = "abacaxi com hortela";
    const r = await criarRecuperacao(eva.id, FORTE);
    // Quem descobriu a senha pede para levar a conta para o e-mail dele, e a dona recupera antes de ele confirmar.
    const invasor = await token(pedirTrocaDeEmail(eva, { email: "outro@exemplo.com", confirmaEmail: "outro@exemplo.com", senha: FORTE }, mandar)), dele = codigo();
    expect((await trocarSenha({ login: "eva@exemplo.com", codigo: r.ok ? r.valor : "", senha: nova, confirmaSenha: nova })).ok).toBe(true);
    expect((await confirmar(invasor, dele)).ok).toBe(false);
    expect((await dadosDaConta(eva.id)).email).toBe("eva@exemplo.com");
  });
  it("errar a senha de alguém trava quem errou, e não o dono da conta", async () => {
    const eva = await criar("eva@exemplo.com"), entra = async (rede: string, senha = FORTE) => (await autenticar("eva@exemplo.com", senha, rede)).ok;
    for (let i = 0; i < 8; i++) await entra("198.51.100.1", "errada");
    expect([await entra("198.51.100.1"), await entra(REDE)]).toEqual([false, true]);
    // De muitas redes ao mesmo tempo, a conta para de aceitar tentativas de fora; quem já está dentro continua confirmando a senha.
    for (let r = 0; r < 24; r++) for (let i = 0; i < 8; i++) await entra(`198.51.100.${r + 10}`, "errada");
    expect([await entra(REDE), (await mudarSenha(eva.id, { senhaAtual: FORTE, senha: "abacaxi com hortela", confirmaSenha: "abacaxi com hortela" }, "x")).ok]).toEqual([false, true]);
    expect(await entra(REDE, "abacaxi com hortela")).toBe(true); // senha nova, contagem nova
  }, 60_000);
  it("de fora, ninguém gasta os pedidos de senha nova do dono", async () => {
    await criar("eva@exemplo.com");
    const pede = async (rede: string) => (await pedirSenha("eva@exemplo.com", rede, mandar)).ok;
    for (let i = 0; i < 5; i++) await pedir("eva@exemplo.com"); // cadastros com o e-mail dela
    for (let i = 0; i < 5; i++) expect(await pede("198.51.100.1")).toBe(true);
    expect([await pede("198.51.100.1"), await pede(REDE)]).toEqual([false, true]);
    for (let i = 0; i < 9; i++) await pede(`198.51.100.${i + 2}`);
    expect(await pede("198.51.100.99")).toBe(false); // e a caixa dela também não enche
  });
  it("uma conta não gasta os e-mails de todos, e a senha nova tem os últimos do dia", async () => {
    const eva = await criar("eva@exemplo.com");
    const troca = (n: number) => pedirTrocaDeEmail(eva, { email: `e${n}@exemplo.com`, confirmaEmail: `e${n}@exemplo.com`, senha: FORTE }, mandar);
    for (let i = 0; i < 5; i++) expect((await troca(i)).ok).toBe(true);
    const antes = caixa.length;
    expect([(await troca(6)).ok, caixa.length]).toEqual([false, antes]);
    await banco().query("insert into envios (para, de_verdade) select 'x' || i, true from generate_series(1, 350) i");
    expect([(await pedir("rui@exemplo.com")).ok, (await pedirSenha("eva@exemplo.com", REDE, mandar)).ok]).toEqual([false, true]);
    await banco().query("insert into envios (para, de_verdade) select 'y' || i, true from generate_series(1, 100) i");
    expect((await pedirSenha("eva@exemplo.com", REDE, mandar)).ok).toBe(false);
  });
  it("os e-mails de cada rede contam pelo dia, e não pela hora", async () => {
    expect(await cabeMais("cartas", REDE, 1)).toBe(true);
    await banco().query("update tentativas set em = now() - interval '23 hours'");
    expect(await cabeMais("cartas", REDE, 1)).toBe(false);
    await banco().query("update tentativas set em = now() - interval '25 hours'");
    expect(await cabeMais("cartas", REDE, 1)).toBe(true);
  });
  it("limite por rede: conta certo mesmo com pedidos juntos, e não guarda o endereço", async () => {
    const r = await Promise.all(Array.from({ length: 9 }, () => cabeMais("entrada", "203.0.113.7", 5)));
    expect(r.filter(Boolean)).toHaveLength(5);
    expect([await cabeMais("cadastro", "203.0.113.7", 5), await cabeMais("entrada", "203.0.113.8", 5)]).toEqual([true, true]);
    expect(redeDe("2001:db8:1:2:aaaa::1")).toBe(redeDe("2001:db8:1:2:bbbb::9"));
    expect(JSON.stringify((await banco().query("select * from tentativas")).rows)).not.toContain("203.0");
    await banco().query("update tentativas set em = now() - interval '61 minutes'");
    expect(await cabeMais("entrada", "203.0.113.7", 5)).toBe(true);
  });
  it("apagar a conta: exige a senha, leva até o pedido em aberto, e o e-mail pode voltar", async () => {
    const eva = await criar("eva@exemplo.com");
    expect((await mudarNome(eva.id, { nome: "Eva", sobrenome: "1" }))?.campo).toBe("sobrenome");
    expect(await mudarNome(eva.id, { nome: "Evinha", sobrenome: "Reis" })).toBeNull();
    await pedirSenha("eva@exemplo.com", REDE, mandar);
    expect((await apagarConta(eu(eva), "errada")).ok).toBe(false);
    const r = await Promise.all([apagarConta(eu(eva), FORTE), apagarConta(eu(eva), FORTE)].map((p) => p.catch(() => ({ ok: false }))));
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    for (const t of ["usuarios", "casais", "confirmacoes", "sessoes"]) expect([t, (await banco().query(`select 1 from ${t}`)).rowCount]).toEqual([t, 0]);
    expect((await criar("eva@exemplo.com")).nome).toBe("Eva");
  });
  it("cinco erros matam o código, mesmo todos juntos; outro código volta a valer", async () => {
    const t = await token(pedir("eva@exemplo.com"));
    const primeiro = codigo();
    await Promise.all(Array.from({ length: 12 }, () => confirmar(t, errado())));
    expect((await confirmar(t, primeiro)).ok).toBe(false);
    expect((await reenviar(t, REDE, mandar)).ok).toBe(false); // ainda não passou um minuto
    await passaUmMinuto();
    expect((await reenviar(t, REDE, mandar)).ok).toBe(true);
    if (codigo() !== primeiro) expect((await confirmar(t, primeiro)).ok).toBe(false);
    expect((await confirmar(t, codigo())).ok).toBe(true);
  });
  it("o código vence", async () => {
    const t = await token(pedir("eva@exemplo.com"));
    await banco().query("update confirmacoes set expira_em = now() - interval '1 second'");
    expect((await confirmar(t, codigo())).ok).toBe(false);
    expect(await pedidoDe(t)).toBeNull();
  });
  it("e-mail que já tem conta: a tela responde igual, e só o dono do e-mail fica sabendo", async () => {
    const eva = await criar("eva@exemplo.com");
    const t = await token(pedir("eva@exemplo.com", null, "Falsa"));
    expect(await pedidoDe(t)).toEqual({ tipo: "conta", email: "eva@exemplo.com" });
    expect(caixa.at(-1)).toMatchObject({ assunto: "Você já tem conta no Juntô" });
    expect(caixa.at(-1)!.codigo).toBeUndefined();
    const { rows } = await banco().query("select serve, dados from confirmacoes");
    expect(rows).toEqual([{ serve: false, dados: null }]);
    expect((await confirmar(t, "000000")).ok).toBe(false);
    expect((await autenticar("eva@exemplo.com", FORTE, REDE)).ok && eva.nome).toBe("Eva");
  });
  it("dois cadastros do mesmo e-mail ao mesmo tempo criam uma conta só", async () => {
    const a = await token(pedir("eva@exemplo.com")), ca = codigo();
    const b = await token(pedir("eva@exemplo.com")), cb = codigo();
    const r = await Promise.all([confirmar(a, ca), confirmar(b, cb)]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await contas()).toBe(1);
    expect((await banco().query("select count(*)::int as n from casais")).rows[0].n).toBe(1);
  });
  it("não enche a caixa de ninguém nem passa do limite do dia", async () => {
    const r = await Promise.all(Array.from({ length: 9 }, () => pedir("eva@exemplo.com")));
    expect(r.filter((x) => x.ok)).toHaveLength(5);
    expect(caixa).toHaveLength(5);
    await banco().query("insert into envios (para, de_verdade) select 'x' || i, true from generate_series(1, 450) i");
    expect((await pedir("outra@exemplo.com")).ok).toBe(false);
    await banco().query("update envios set em = now() - interval '25 hours'");
    expect((await pedir("outra@exemplo.com")).ok).toBe(true);
  });
  it("se o e-mail não sai, o pedido não fica guardado", async () => {
    const d = { nome: "Eva", sobrenome: "Souza", email: "eva@exemplo.com", confirmaEmail: "eva@exemplo.com", senha: FORTE, confirmaSenha: FORTE, convite: null, maior: "sim", aceite: "sim" };
    expect(await pedirConta({ ...d, maior: "" }, mandar)).toMatchObject({ ok: false, campo: "maior" });
    expect((await pedirConta(d, async () => false)).ok).toBe(false);
    expect((await banco().query("select 1 from confirmacoes")).rowCount).toBe(0);
  });
  it("fechado, só entra quem tem convite", async () => {
    const eva = await criar("eva@exemplo.com");
    process.env.CADASTRO_ABERTO = "";
    expect((await pedir("gil@exemplo.com")).ok).toBe(false);
    expect((await pedir("gil@exemplo.com", "A".repeat(22))).ok).toBe(false);
    const gil = await criar("gil@exemplo.com", await token(criarConvite(eu(eva))), "Gil");
    expect(gil).toMatchObject({ casal: eva.casal, lado: 2 });
  });

  it("convite: serve uma vez, some quando o par entra e pode ser cancelado", async () => {
    const eva = await criar("eva@exemplo.com");
    const velho = await token(criarConvite(eu(eva))), novo = await token(criarConvite(eu(eva)));
    expect([await lerConvite(velho), (await conviteDe(eva.casal))?.token]).toEqual([null, novo]);
    expect(await lerConvite(novo)).toEqual({ casal: eva.casal, nome: "Eva", sobrenome: "Souza" });
    // Dois abriram o mesmo link: entra o primeiro, e o outro não vira conta solta.
    const a = await token(pedir("gil@exemplo.com", novo)), ca = codigo();
    const b = await token(pedir("ivo@exemplo.com", novo)), cb = codigo();
    const r = await Promise.all([confirmar(a, ca), confirmar(b, cb)]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await contas()).toBe(2);
    expect((await criarConvite(eu(eva))).ok).toBe(false);
    const lia = await criar("lia@exemplo.com");
    const dela = await token(criarConvite(eu(lia)));
    await cancelarConvite(lia.casal);
    expect(await lerConvite(dela)).toBeNull();
    const vencido = await token(criarConvite(eu(lia)));
    await banco().query("update convites set expira_em = now() - interval '1 second'");
    expect([await lerConvite(vencido), await conviteDe(lia.casal)]).toEqual([null, null]);
  });
  /** Convida e devolve o que veio no link da mensagem. */
  const porEmail = async (quem: Usuario, para: string) => {
    const r = await convidarPorEmail(eu(quem), para, mandar);
    if (!r.ok) throw new Error(r.erro);
    await r.entregar!();
    const [, convite, prova] = caixa.at(-1)!.botao!.url.match(/\/convite\/([\w-]{22})\?c=([\w-]{22})$/)!;
    return { convite, prova };
  };
  const dados = { nome: "Gil", sobrenome: "Reis", senha: FORTE, confirmaSenha: FORTE, maior: "sim", aceite: "sim" };
  it("convite por e-mail: a pessoa escolhe nome e senha e já entra, sem código", async () => {
    const eva = await criar("eva@exemplo.com");
    const c = await porEmail(eva, " Gil@Exemplo.com ");
    expect(caixa.at(-1)).toMatchObject({ para: "gil@exemplo.com", assunto: "Eva chamou você para o Juntô" });
    expect(await lerConviteDoEmail(c.convite, c.prova)).toEqual({ casal: eva.casal, nome: "Eva", sobrenome: "Souza", email: "gil@exemplo.com", temConta: false });
    // Quem só tem o link, como quem convidou, não vê a prova nem entra no lugar da pessoa.
    expect(await conviteDe(eva.casal)).toEqual({ token: c.convite, email: "gil@exemplo.com" });
    for (const prova of ["", "A".repeat(22), c.convite]) {
      expect(await lerConviteDoEmail(c.convite, prova)).toBeNull();
      expect((await aceitarPeloEmail({ ...dados, convite: c.convite, prova })).ok).toBe(false);
    }
    expect(await aceitarPeloEmail({ ...dados, ...c, aceite: "" })).toMatchObject({ ok: false, campo: "aceite" });
    expect(await aceitarPeloEmail({ ...dados, ...c, senha: "12345678", confirmaSenha: "12345678" })).toMatchObject({ ok: false, campo: "senha" });
    const r = await Promise.all([aceitarPeloEmail({ ...dados, ...c }), aceitarPeloEmail({ ...dados, ...c })]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect(await parceiroDe(eva.id)).toMatchObject({ nome: "Gil", casal: eva.casal, lado: 2 });
    expect([(await autenticar("gil@exemplo.com", FORTE, REDE)).ok, await conviteDe(eva.casal)]).toEqual([true, null]);
    expect(await aceitou((await parceiroDe(eva.id))!.id)).toBe(true);
  });
  it("convite por e-mail: mandar de novo mantém o link, trocar de e-mail derruba o antigo", async () => {
    const eva = await criar("eva@exemplo.com");
    const um = await porEmail(eva, "gil@exemplo.com"), dois = await porEmail(eva, "gil@exemplo.com");
    expect([dois.convite === um.convite, await lerConviteDoEmail(um.convite, um.prova)]).toEqual([true, null]);
    const outro = await porEmail(eva, "ivo@exemplo.com");
    expect([await lerConvite(um.convite), (await lerConviteDoEmail(outro.convite, outro.prova))?.email]).toEqual([null, "ivo@exemplo.com"]);
    for (const ruim of ["", "gil", "eva@exemplo.com"]) expect((await convidarPorEmail(eu(eva), ruim, mandar)).ok).toBe(false);
    // Um casal não usa o Juntô para encher a caixa dos outros.
    const mais = []; for (let i = 0; i < 4; i++) mais.push((await convidarPorEmail(eu(eva), `p${i}@exemplo.com`, mandar)).ok);
    expect(mais).toEqual([true, true, false, false]);
  });
  it("convite por e-mail: quem já tem conta entra com ela, e não ganha outra", async () => {
    const eva = await criar("eva@exemplo.com"), gil = await criar("gil@exemplo.com", null, "Gil");
    const c = await porEmail(eva, "gil@exemplo.com");
    expect((await lerConviteDoEmail(c.convite, c.prova))?.temConta).toBe(true);
    expect(await aceitarPeloEmail({ ...dados, ...c })).toMatchObject({ ok: false, erro: expect.stringContaining("já tem conta") });
    expect((await lerConvite(c.convite))?.casal).toBe(eva.casal); // a tentativa não gastou o convite
    expect((await entrarNoCasal(eu(gil), c.convite)).ok).toBe(true);
    expect((await convidarPorEmail(eu(eva), "ivo@exemplo.com", mandar)).ok).toBe(false);
  });
  it("cadastro: o e-mail do par é opcional e só é usado depois da confirmação", async () => {
    const com = (emailPar: string) => pedirConta({ nome: "Eva", sobrenome: "Souza", email: "eva@exemplo.com", confirmaEmail: "eva@exemplo.com", senha: FORTE, confirmaSenha: FORTE, convite: null, maior: "sim", aceite: "sim", emailPar }, mandar);
    expect([await com("gil"), await com("EVA@exemplo.com")]).toMatchObject([{ ok: false, campo: "emailPar" }, { ok: false, campo: "emailPar" }]);
    const t = await token(com(" Gil@exemplo.com"));
    expect(caixa.map((c) => c.para)).toEqual(["eva@exemplo.com"]); // nada para o par ainda
    expect(await confirmar(t, codigo())).toMatchObject({ ok: true, valor: { convidar: "gil@exemplo.com" } });
  });
  it("quem entra confirma a divisão que o outro escolheu sozinho", async () => {
    const eva = await criar("eva@exemplo.com");
    await definirObjetivo(eva.casal, { nome: "Casa", valor: 40000, novo: false, divisao: { lado: 1, minha: 70 } });
    expect(await objetivoAtual(eva.casal)).toMatchObject({ parte1: 70, proposta: null });
    expect((await aceitarPeloEmail({ ...dados, ...(await porEmail(eva, "gil@exemplo.com")) })).ok).toBe(true);
    expect(await objetivoAtual(eva.casal)).toMatchObject({ parte1: 50, proposta: 70, propostaDe: 1 });
  });
  it("quem já tinha conta e estava sozinho entra no casal levando o que guardou", async () => {
    const eva = await criar("eva@exemplo.com"), gil = await criar("gil@exemplo.com", null, "Gil");
    for (const p of [eva, gil]) { await criarCartela(p.id, 500); await definirMarca(p.id, (await cartelaAtual(p.id))!.bolinhas[0].id, true); }
    await definirObjetivo(eva.casal, { nome: "Praia", valor: 1000, novo: false });
    await definirObjetivo(gil.casal, { nome: "Moto", valor: 9000, novo: false });
    const convite = await token(criarConvite(eu(eva)));
    expect((await entrarNoCasal(eu(eva), convite)).ok).toBe(false); // o próprio
    expect((await entrarNoCasal(eu(gil), convite)).ok).toBe(true);
    expect(await parceiroDe(eva.id)).toMatchObject({ id: gil.id, casal: eva.casal, lado: 2 });
    expect((await todasAsMarcas(eva.casal)).map((m) => m.lado).sort()).toEqual([1, 2]);
    expect((await objetivoAtual(eva.casal))?.nome).toBe("Praia");
    expect((await banco().query("select id from casais")).rows).toEqual([{ id: eva.casal }]);
    // Já com par, não troca de casal.
    const lia = await criar("lia@exemplo.com");
    expect((await entrarNoCasal(eu({ ...gil, casal: eva.casal }), await token(criarConvite(eu(lia))))).ok).toBe(false);
  });
  it("dois que se convidaram e aceitam ao mesmo tempo ficam juntos, sem travar", async () => {
    const eva = await criar("eva@exemplo.com"), gil = await criar("gil@exemplo.com", null, "Gil");
    const dela = await token(criarConvite(eu(eva))), dele = await token(criarConvite(eu(gil)));
    const r = await Promise.all([entrarNoCasal(eu(gil), dela), entrarNoCasal(eu(eva), dele)]);
    expect(r.filter((x) => x.ok)).toHaveLength(1);
    expect((await parceiroDe(eva.id))?.id).toBe(gil.id);
    expect((await banco().query("select 1 from casais")).rowCount).toBe(1);
  });

  it("esqueci a senha: troca, sai de todos os aparelhos e não revela quem tem conta", async () => {
    const eva = await criar("eva@exemplo.com");
    const sessao = (await abrirSessao(eva.id)).token;
    const nova = { senha: "abacaxi com hortelã", confirmaSenha: "abacaxi com hortelã" };
    const r = await pedirSenha("eva@exemplo.com", REDE, mandar);
    if (!r.ok || !("entregar" in r)) throw new Error();
    await r.entregar!();
    const c = codigo();
    expect(await confirmar(r.valor, c, { senha: "12345678", confirmaSenha: "12345678" })).toMatchObject({ ok: false, campo: "senha" });
    expect((await confirmar(r.valor, c, nova)).ok).toBe(true);
    expect([await usuarioDaSessao(sessao), (await autenticar("eva@exemplo.com", FORTE, REDE)).ok, (await autenticar("eva@exemplo.com", nova.senha, REDE)).ok]).toEqual([null, false, true]);
    const antes = caixa.length;
    const ninguem = await pedirSenha("ninguem@exemplo.com", REDE, mandar);
    if (!ninguem.ok || !("entregar" in ninguem)) throw new Error();
    await ninguem.entregar!();
    expect([await pedidoDe(ninguem.valor), caixa.length]).toEqual([{ tipo: "senha", email: "ninguem@exemplo.com" }, antes]);
    expect((await confirmar(ninguem.valor, "123456", nova)).ok).toBe(false);
  });
  it("e-mail: conta antiga cadastra o seu, com a senha, e entra dos dois jeitos", async () => {
    const rui = await pessoa("rui", null);
    const trocar = (email: string, senha = SENHA) => pedirTrocaDeEmail(rui, { email, confirmaEmail: email, senha }, mandar);
    expect((await trocar("rui@exemplo.com", "errada")).ok).toBe(false);
    const t = await token(trocar("rui@exemplo.com"));
    expect((await dadosDaConta(rui.id)).email).toBeNull();
    expect(await confirmar(t, codigo())).toMatchObject({ ok: true, valor: { tipo: "email", emailAntigo: null } });
    for (const e of ["rui", "rui@exemplo.com"]) expect((await autenticar(e, SENHA, REDE)).ok).toBe(true);
    // Um código de senha pedido no e-mail antigo não serve depois da troca.
    const s = await pedirSenha("rui@exemplo.com", REDE, mandar);
    if (!s.ok || !("entregar" in s)) throw new Error();
    await s.entregar!();
    const c = codigo();
    expect(await confirmar(await token(trocar("novo@exemplo.com")), codigo())).toMatchObject({ valor: { emailAntigo: "rui@exemplo.com" } });
    expect((await confirmar(s.valor, c, { senha: FORTE, confirmaSenha: FORTE })).ok).toBe(false);
    // E-mail de outra pessoa não dá para tomar.
    await criar("eva@exemplo.com");
    const tomar = await token(trocar("eva@exemplo.com"));
    expect((await confirmar(tomar, "000000")).ok).toBe(false);
    expect((await dadosDaConta(rui.id)).email).toBe("novo@exemplo.com");
  });
});
