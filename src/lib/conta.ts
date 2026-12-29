import type { PoolClient } from "pg";
import { strToU8, zipSync, type Zippable } from "fflate";
import { banco, DO_CASAL, transacao } from "./banco";
import { conferirSenha, travarCasal, type Eu, type Resultado } from "./contas";
import { VERSAO } from "./termos";
import { PARA_OBJETIVO } from "./dinheiro";
import { acertarRegua } from "./divisao";
import { ordemDo } from "./marcos";
import { ehCor, type Cor } from "./cores";
import { limparNome, problemaNoNome, type Problema } from "./validar";

/** O que a própria pessoa manda na conta dela: termos, nome, os dados e o fim. */
/** A versão dos termos que a pessoa aceitou por último; nula, nenhuma. */
export async function versaoAceita(usuarioId: number): Promise<string | null> {
  return (await banco().query<{ v: string | null }>("select termos_versao as v from usuarios where id = $1", [usuarioId])).rows[0]?.v ?? null;
}
export const aceitou = async (usuarioId: number) => (await versaoAceita(usuarioId)) === VERSAO;
export async function aceitar(usuarioId: number): Promise<void> {
  await banco().query("update usuarios set termos_versao = $2, termos_em = now() where id = $1 and termos_versao is distinct from $2", [usuarioId, VERSAO]);
}

export async function mudarNome(usuarioId: number, d: { nome: string; sobrenome: string }): Promise<Problema | null> {
  const problema = problemaNoNome(d);
  if (problema) return problema;
  await banco().query("update usuarios set nome = $2, sobrenome = $3 where id = $1", [usuarioId, limparNome(d.nome), limparNome(d.sobrenome)]);
  return null;
}

/** A cor da pessoa; nula, a de sempre. O banco não deixa os dois do casal ficarem com a mesma. */
export async function mudarCor(usuarioId: number, cor: Cor | null): Promise<string | null> {
  if (cor !== null && !ehCor(cor)) return "Escolha uma das cores da lista.";
  try {
    await banco().query("update usuarios set cor = $2 where id = $1", [usuarioId, cor]);
    return null;
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return "O seu par acabou de escolher essa cor. Escolha outra.";
    throw e;
  }
}

/** Tudo o que o Juntô tem de uma pessoa, e só dela. O que o par escreveu para ela não entra: é do par. */
export async function dadosDaPessoa(usuarioId: number): Promise<Record<string, unknown>> {
  const um = async (sql: string) => (await banco().query(sql, [usuarioId])).rows;
  const [conta, sessoes, aparelhos, cartelas, bolinhas, retiradas, rendimentos, conferencias, apostas, provocacoes, bilhetes, fotos, meses, trofeus, lembrete, objetivo, pessoais, convite, mensagens, dias] = await Promise.all([
    um("select nome, sobrenome, email, login as usuario, cor, criado_em, visto_em, termos_versao, termos_em from usuarios where id = $1"),
    um("select expira_em from sessoes where usuario_id = $1 and expira_em > now() order by 1"),
    um("select a.endpoint as endereco from aparelhos a join sessoes s on s.token_hash = a.sessao_hash where s.usuario_id = $1"),
    um("select numero, meta, criada_em from cartelas where usuario_id = $1 order by numero"),
    um("select c.numero as cartela, b.valor, b.marcada_em from bolinhas b join cartelas c on c.id = b.cartela_id where c.usuario_id = $1 and b.marcada_em is not null order by b.marcada_em"),
    um("select valor, motivo, do_objetivo, criada_em from retiradas where usuario_id = $1 order by criada_em"),
    um("select to_jsonb(t) - 'id' - 'usuario_id' as l from rendimentos t where usuario_id = $1 order by id"),
    um("select valor, esperado, feita_em from conferencias where usuario_id = $1 order by feita_em"),
    um("select mes, premio, mudada_em from apostas where usuario_id = $1 order by mes"),
    um("select texto, criada_em, vista_em from provocacoes where de = $1 order by criada_em"),
    um("select objetivo, parte, texto, escrito_em, aberto_em from bilhetes where de = $1 order by escrito_em"),
    um("select objetivo, parte, frase, criado_em from marcos where usuario_id = $1 order by criado_em"),
    um("select to_jsonb(t) - 'casal_id' - 'usuario_id' as l from meses_em_dupla t where usuario_id = $1 order by mes"),
    um("select to_jsonb(t) - 'usuario_id' as l from trofeus t where usuario_id = $1 order by chave"),
    um("select to_jsonb(t) - 'usuario_id' as l from lembretes t where usuario_id = $1"),
    um("select o.nome, o.valor, o.prazo::text, case u.lado when 1 then o.parte1 else 100 - o.parte1 end as minha_porcentagem from objetivo o join usuarios u on u.casal_id = o.casal_id where u.id = $1"),
    um(`select m.nome, m.valor, m.criada_em, m.terminada_em, coalesce((select json_agg(json_build_object('valor', b.valor, 'marcada_em', b.marcada_em) order by b.marcada_em) from bolinhas_pessoais b where b.meta_id = m.id and b.marcada_em is not null), '[]') as bolinhas_marcadas
          from metas_pessoais m where m.usuario_id = $1 order by m.id`),
    um("select email, expira_em from convites where de = $1 and email is not null and expira_em > now()"),
    um("select m.tipo, m.nota, m.escolhas, m.texto, m.tela, m.aparelho, m.navegador, m.criada_em, coalesce((select json_agg(json_build_object('texto', r.texto, 'em', r.criada_em) order by r.id) from respostas r where r.mensagem_id = m.id), '[]') as respostas from mensagens m where m.usuario_id = $1 order by m.id"),
    um("select dia::text from presencas where usuario_id = $1 order by dia"),
  ]);
  const soltar = (linhas: { l: unknown }[]) => linhas.map((x) => x.l);
  return {
    conta: conta[0], entradas_abertas: sessoes, aparelhos_com_avisos: aparelhos, cartelas, bolinhas_marcadas: bolinhas, retiradas, rendimentos: soltar(rendimentos), conferencias,
    apostas, provocacoes_enviadas: provocacoes, bilhetes_escritos: bilhetes, fotos_do_caminho: fotos, meses_em_dupla: soltar(meses), trofeus: soltar(trofeus), lembrete: soltar(lembrete)[0] ?? null, meta_do_casal: objetivo[0] ?? null, metas_pessoais: pessoais, convite_enviado: convite[0] ?? null, mensagens_enviadas: mensagens, dias_de_uso: dias.map((d) => d.dia),
  };
}

/** Os dados num arquivo de texto e as fotos que a pessoa enviou, tudo num zip. */
export async function meusDados(usuarioId: number): Promise<Uint8Array> {
  const zip: Zippable = { "meus-dados.json": strToU8(JSON.stringify(await dadosDaPessoa(usuarioId), null, 2)) };
  const { rows } = await banco().query<{ nome: string; foto: Buffer }>(
    `select 'caminho-' || base || '-' || parte as nome, foto from marcos where usuario_id = $1
     union all select 'objetivo', o.foto from objetivo o join usuarios u on u.casal_id = o.casal_id where u.id = $1 and o.foto is not null
     union all select 'mensagem-' || p.mensagem_id || '-' || p.ordem + 1, p.foto from mensagens_prints p join mensagens m on m.id = p.mensagem_id where m.usuario_id = $1`, [usuarioId]);
  for (const f of rows) zip[`fotos/${f.nome}.jpg`] = [f.foto, { level: 0 }];
  return zipSync(zip);
}

/**
 * Os objetivos já alcançados foram pagos pelos dois, e a base soma o preço deles. Quando um sai com o que guardou,
 * a base encolhe na mesma proporção: sem isso, quem fica veria o objetivo atual zerado até repor a parte do outro.
 */
async function acertarBase(c: PoolClient, casal: number, antes: number): Promise<void> {
  const { rows: [o] } = await c.query<{ base: number; total: number }>(`select base, ${PARA_OBJETIVO} as total from objetivo where casal_id = $1`, [casal]);
  if (!o) return;
  const parte = antes > 0 ? Math.min(1, Math.max(0, o.total) / antes) : 1;
  const { rows: usadas } = await c.query<{ base: number }>(
    `select base from objetivo where casal_id = $1 union select base from marcos where casal_id = $1 union select base from bilhetes where de in ${DO_CASAL} order by 1`, [casal]);
  // A base também diz de qual objetivo são as fotos e os bilhetes: cada uma continua única e na mesma ordem.
  const novas = new Map<number, number>();
  let ultima = -1;
  for (const { base } of usadas) {
    ultima = Math.max(ultima + 1, Math.floor(base * parte));
    novas.set(base, ultima);
    if (ultima === base) continue;
    await c.query("update marcos set base = $3 where casal_id = $1 and base = $2", [casal, base, ultima]);
    await c.query(`update bilhetes set base = $3 where de in ${DO_CASAL} and base = $2`, [casal, base, ultima]);
    await c.query("update objetivo set base = $3 where casal_id = $1 and base = $2", [casal, base, ultima]);
  }
  await c.query(`update objetivo set mudado_em = clock_timestamp(), prazo_de = least(prazo_de, greatest(0, ${PARA_OBJETIVO} - base)) where casal_id = $1`, [casal]);
  // Os marcos que já festejou não voltam a aparecer.
  const { rows: [u] } = await c.query<{ id: number; v: string | null }>("select id, marco_visto as v from usuarios where casal_id = $1", [casal]);
  if (!u?.v) return;
  const visto = Number(u.v), deQual = novas.get(Math.floor(visto / 1000));
  await c.query("update usuarios set marco_visto = $2 where id = $1", [u.id, deQual === undefined ? ordemDo(novas.get(o.base)!, 0) : ordemDo(deQual, visto % 1000)]);
}

type Saida = { email: string | null; par: number | null };
/** Tira a pessoa e o que é dela. Quem chama já segurou o casal. */
async function tirar(c: PoolClient, casal: number, id: number): Promise<Saida | null> {
  const { rows: pessoas } = await c.query<{ id: number; email: string | null }>("select id, email from usuarios where casal_id = $1", [casal]);
  const quem = pessoas.find((p) => p.id === id);
  if (!quem) return null;
  const { rows: [{ total }] } = await c.query<{ total: number }>(`select ${PARA_OBJETIVO} as total`, [casal]);
  if (quem.email) await c.query("delete from confirmacoes where email = $1", [quem.email]);
  await c.query("delete from cartelas where usuario_id = $1", [id]);
  await c.query("delete from usuarios where id = $1", [id]);
  const par = pessoas.find((p) => p.id !== id)?.id ?? null;
  if (par === null) await c.query("delete from casais where id = $1", [casal]);
  else {
    await acertarBase(c, casal, total);
    // A divisão era um acordo dos dois. Se outra pessoa entrar, combinam de novo.
    await c.query("update objetivo set parte1 = 50, proposta = null, proposta_de = null where casal_id = $1", [casal]);
    await acertarRegua(c, casal);
  }
  return { email: quem.email, par };
}

/**
 * Apaga a pessoa e tudo o que é dela, na hora. O par, se houver, continua com o que é dele e com o objetivo dos dois.
 * As cópias de segurança perdem a pessoa sozinhas, em até 30 dias (copias.ts).
 */
export async function apagarConta(eu: Eu, senha: string): Promise<Resultado<Saida>> {
  const conferida = await conferirSenha(eu.id, senha);
  if (!conferida.ok) return conferida;
  const { casal } = conferida.valor;
  return transacao(async (c): Promise<Resultado<Saida>> => {
    await travarCasal(c, casal);
    const saida = await tirar(c, casal, eu.id);
    return saida ? { ok: true, valor: saida } : { ok: false, erro: "Não deu para apagar agora. Tente de novo." };
  });
}

/** Para comparar o nome digitado sem ligar para acento, maiúscula ou espaço a mais. */
const simples = (n: string) => limparNome(n).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export type Excluida = { casal: number; nome: string; emails: string[]; par: number | null };
/**
 * O dono exclui pelo painel: a pessoa ou, com `osDois`, o casal inteiro de uma vez. Quem cuida do Juntô, e o par, não saem por aqui.
 * `nome` é o que ele digitou para confirmar. Quem chama já conferiu que é o dono, com o painel aberto.
 */
export async function excluirPeloPainel(id: number, osDois: boolean, nome: string): Promise<Resultado<Excluida>> {
  const SUMIU = { ok: false, erro: "Essa conta não existe mais." } as const;
  const casal = (await banco().query<{ c: number }>("select casal_id as c from usuarios where id = $1", [id])).rows[0]?.c;
  if (casal === undefined) return SUMIU;
  return transacao(async (c): Promise<Resultado<Excluida>> => {
    await travarCasal(c, casal);
    const { rows } = await c.query<{ id: number; nome: string; primeiro: string; dono: boolean }>(
      "select id, concat_ws(' ', nome, sobrenome) as nome, nome as primeiro, dono from usuarios where casal_id = $1 order by id = $2 desc", [casal, id]);
    if (rows[0]?.id !== id) return SUMIU;
    if (rows.some((p) => p.dono)) return { ok: false, erro: "Quem cuida do Juntô, e o par, não podem ser excluídos pelo painel." };
    const saem = osDois ? rows : rows.slice(0, 1);
    if (simples(nome) !== simples(rows[0].nome)) return { ok: false, erro: `Digite o nome como está na conta: ${rows[0].nome}.` };
    const emails: string[] = [];
    let par: number | null = null;
    for (const p of saem) {
      const saida = (await tirar(c, casal, p.id))!;
      if (saida.email) emails.push(saida.email);
      par = saida.par;
    }
    return { ok: true, valor: { casal, nome: rows[0].primeiro, emails, par } };
  });
}
