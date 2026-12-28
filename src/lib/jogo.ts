import { cache } from "react";
import { aparelhosDe, enviar } from "./avisos";
import { banco, DO_CASAL, transacao } from "./banco";
import { todasAsMarcas } from "./cartelas";
import { parceiroDe, travarCasal, type Eu, type Lado, type Resultado } from "./contas";
import { PARA_OBJETIVO, rendimentos, retiradas } from "./dinheiro";
import { acertarRegua, propor } from "./divisao";
import { duplas } from "./dupla";
import { fotoComMarca, type Foto } from "./foto";
import { parteValida } from "./partes";
import { movimentos } from "./pote";
import { prazoValido, type Prazo } from "./prazo";
import { hojeAqui, linhaUnica, PROVOCACOES_POR_DIA, reais, TEXTO_MAXIMO, type Lembrete } from "./regras";
import { planoDe, recadoDoPlano, ritmosDeAgora, type Plano } from "./ritmo";
import { escolhasDeRitmo } from "./ritmos";
import { CHAVES, trofeusDe } from "./trofeus";

const AQUI = "at time zone 'America/Sao_Paulo'";

/* ---------- Objetivo dos dois ---------- */
/** `foto` é a versão da imagem, ou null se não há. */
export type Objetivo = { nome: string; valor: number; base: number; foto: string | null; prazo: Prazo | null; parte1: number; proposta: number | null; propostaDe: Lado | null };

export const objetivoAtual = cache(async (casal: number): Promise<Objetivo | null> => {
  const { rows } = await banco().query<Objetivo>(
    `select nome, valor, base, parte1, proposta, proposta_de as "propostaDe", case when foto is not null then md5(foto) end as foto,
            case when prazo is not null then json_build_object('ate', prazo, 'desde', prazo_desde, 'de', prazo_de) end as prazo from objetivo where casal_id = $1`,
    [casal],
  );
  return rows[0] ?? null;
});

/** `tem`: as marcas das fotos que já estão no aparelho. */
export async function fotoDoObjetivo(casal: number, tem: string[] = []): Promise<Foto | null> {
  const { rows } = await banco().query<Foto>(`select ${fotoComMarca(2)} from objetivo where casal_id = $1 and foto is not null`, [casal, tem]);
  return rows[0] ?? null;
}

/** O navegador sempre manda JPEG; o que não for, não entra. */
export const fotoValida = (f: Buffer) => f.length <= 700_000 && f.subarray(0, 3).toString("hex") === "ffd8ff";

/** `divisao`: a porcentagem de quem está criando. Só vale na criação; depois, é com proporDivisao.
 * `foto`: uma imagem troca, null tira, undefined mantém. `prazo`: 'AAAA-MM-DD' ou null para não ter data. `novo` só vale se o atual já foi alcançado. */
export async function definirObjetivo(casal: number, d: { nome: string; valor: number; foto?: Buffer | null; prazo?: string | null; novo: boolean; divisao?: { lado: Lado; minha: number } }, hoje = hojeAqui()): Promise<Resultado<{ propos: boolean }>> {
  const nome = linhaUnica(d.nome);
  if (nome.length < 1 || nome.length > 40) return { ok: false, erro: "Dê um nome à meta, com até 40 letras." };
  if (!Number.isInteger(d.valor) || d.valor < 100 || d.valor > 999_999)
    return { ok: false, erro: `Escolha um valor entre ${reais(100)} e ${reais(999_999)}.` };
  if (d.foto && !fotoValida(d.foto))
    return { ok: false, erro: "Não consegui usar essa foto. Tente outra." };
  if (d.divisao && !parteValida(d.divisao.minha)) return { ok: false, erro: "Escolha a divisão entre 10% e 90%, de 5 em 5." };
  const prazo = d.prazo ?? null;
  return transacao(async (c) => {
    await travarCasal(c, casal);
    const { rows } = await c.query<{ base: number; valor: number; total: number; prazo: string | null }>(
      `select base, valor, prazo::text, ${PARA_OBJETIVO} as total from objetivo where casal_id = $1`,
      [casal],
    );
    const atual = rows[0];
    const proximo = d.novo && atual && atual.total - atual.base >= atual.valor;
    const base = (atual?.base ?? 0) + (proximo ? atual.valor : 0);
    // Manter uma data que já passou é permitido: quem só troca a foto não precisa resolver isso agora.
    const mudouPrazo = proximo || prazo !== (atual?.prazo ?? null);
    if (mudouPrazo && prazo !== null && !prazoValido(prazo, hoje)) return { ok: false, erro: "Escolha uma data depois de hoje." };
    await c.query(
      `insert into objetivo (nome, valor, base, foto, casal_id) values ($1, $2, $3, $4, $6)
       on conflict (casal_id) do update set nome = $1, valor = $2, base = $3, mudado_em = clock_timestamp(),
         foto = case when $5 then $4 else objetivo.foto end`,
      [nome, d.valor, base, d.foto ?? null, proximo || d.foto !== undefined, casal],
    );
    // Mudar a data recomeça a conta do ritmo de hoje.
    if (mudouPrazo)
      await c.query(`update objetivo set prazo = $2::date, prazo_desde = case when $2 is not null then $3::date end,
                       prazo_de = case when $2 is not null then greatest(0, ${PARA_OBJETIVO} - base) end where casal_id = $1`, [casal, prazo, hoje]);
    // Corrigir o nome vale também para o álbum. O de objetivos anteriores fica como estava.
    for (const [t, dono] of [["marcos", "usuario_id"], ["bilhetes", "de"]]) await c.query(`update ${t} set objetivo = $3 where ${dono} in ${DO_CASAL} and base = $2 and objetivo <> $3`, [casal, base, nome]);
    await acertarRegua(c, casal);
    const propos = !atual && d.divisao ? await propor(c, { casal, lado: d.divisao.lado }, d.divisao.minha) : null;
    return { ok: true, valor: { propos: propos !== null && !propos.valeu } };
  });
}

/* ---------- Aposta do mês ---------- */
export type Aposta = { mes: string; premio: string; lado: Lado };

export const apostas = cache(async (casal: number): Promise<Map<string, Aposta>> => {
  const { rows } = await banco().query<Aposta>(`select a.mes, a.premio, u.lado from apostas a join usuarios u on u.id = a.usuario_id where a.casal_id = $1`, [casal]);
  return new Map(rows.map((a) => [a.mes, a]));
});

/** Só a do mês que está correndo: a de um mês encerrado não muda mais. */
export async function apostar(eu: Eu, texto: string): Promise<Resultado<{ mudou: boolean; premio: string }>> {
  const premio = linhaUnica(texto).replace(/^quem perder,?\s+/i, "").replace(/\.+$/, "");
  if (premio.length < 1 || premio.length > TEXTO_MAXIMO) return { ok: false, erro: `Escreva o que quem perder faz, com até ${TEXTO_MAXIMO} letras.` };
  if ((await duplas(eu.casal)).has(hojeAqui().slice(0, 7))) return { ok: false, erro: "Este mês é em dupla: ninguém perde, então não tem aposta." };
  const { rowCount } = await banco().query(
    `insert into apostas (mes, premio, usuario_id, casal_id) values (to_char(now() ${AQUI}, 'YYYY-MM'), $1, $2, $3)
     on conflict (casal_id, mes) do update set premio = $1, usuario_id = $2, mudada_em = clock_timestamp() where apostas.premio <> $1`,
    [premio, eu.id, eu.casal],
  );
  return { ok: true, valor: { mudou: rowCount === 1, premio } };
}

export async function avisarAposta(eu: { id: number; nome: string }, premio: string): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `${eu.nome} fez a aposta do mês`, corpo: `Quem perder ${premio}.`, url: "/ranking" });
}

/* ---------- Provocações ---------- */
export type Provocacao = { id: string; texto: string };

export async function provocar(eu: { id: number }, digitado: string): Promise<Resultado<null>> {
  const texto = linhaUnica(digitado);
  if (texto.length < 1 || texto.length > TEXTO_MAXIMO) return { ok: false, erro: `Escreva uma provocação com até ${TEXTO_MAXIMO} letras.` };
  if (!(await parceiroDe(eu.id))) return { ok: false, erro: "Seu par ainda não tem conta." };
  return transacao(async (c) => {
    // Segura a linha: toques juntos não passam do limite.
    await c.query("select 1 from usuarios where id = $1 for update", [eu.id]);
    const { rowCount } = await c.query(
      `insert into provocacoes (de, texto) select $1, $2
        where (select count(*) from provocacoes where de = $1 and (criada_em ${AQUI})::date = (now() ${AQUI})::date) < $3`,
      [eu.id, texto, PROVOCACOES_POR_DIA],
    );
    return rowCount === 1 ? { ok: true, valor: null } : { ok: false, erro: `Você já usou as ${PROVOCACOES_POR_DIA} provocações de hoje. Amanhã tem mais.` };
  });
}

/** O aviso não conta o que é: a surpresa fica para quando abrir. */
const MISTERIOS: ((nome: string) => { titulo: string; corpo: string })[] = [
  (n) => ({ titulo: `${n} deixou uma coisa pra você 👀`, corpo: "Só dá para ver abrindo o Juntô." }),
  (n) => ({ titulo: "Psiu… ei, você", corpo: `${n} falou de você no Juntô. Quer saber o quê?` }),
  (n) => ({ titulo: "Tem uma surpresa no Juntô 🎁", corpo: `Foi ${n} que deixou. Toque para abrir.` }),
  (n) => ({ titulo: `${n} teve coragem de mandar isso`, corpo: "Toque para ver com seus próprios olhos." }),
];
export async function avisarProvocacao(eu: { id: number; nome: string }): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { ...MISTERIOS[Math.floor(Math.random() * MISTERIOS.length)](eu.nome), url: "/" });
}

export async function naoVistas(eu: Eu): Promise<Provocacao[]> {
  const { rows } = await banco().query<Provocacao>(
    `select id::text, texto from provocacoes where de in ${DO_CASAL} and de <> $2 and vista_em is null order by id limit 10`,
    [eu.casal, eu.id],
  );
  return rows;
}

export async function verProvocacao(eu: Eu, id: string): Promise<void> {
  if (!/^\d{1,18}$/.test(id)) return;
  await banco().query(`update provocacoes set vista_em = now() where id = $3 and de in ${DO_CASAL} and de <> $2 and vista_em is null`, [eu.casal, eu.id, id]);
}

/** A última que a pessoa mandou e quantas ainda pode mandar hoje. */
export const minhasProvocacoes = cache(async (usuarioId: number): Promise<{ ultima: { texto: string; vista: boolean } | null; restam: number }> => {
  const { rows } = await banco().query<{ texto: string; vista: boolean; hoje: boolean }>(
    `select texto, vista_em is not null as vista, (criada_em ${AQUI})::date = (now() ${AQUI})::date as hoje
       from provocacoes where de = $1 order by id desc limit $2`,
    [usuarioId, PROVOCACOES_POR_DIA],
  );
  return { ultima: rows[0] ?? null, restam: PROVOCACOES_POR_DIA - rows.filter((r) => r.hoje).length };
});

/** Quantas cada um mandou em cada ano. */
export async function provocacoesPorAno(casal: number): Promise<{ ano: string; de: number; quantas: number }[]> {
  const { rows } = await banco().query<{ ano: string; de: number; quantas: number }>(
    `select to_char(p.criada_em ${AQUI}, 'YYYY') as ano, u.lado as de, count(*)::int as quantas from provocacoes p join usuarios u on u.id = p.de where u.casal_id = $1 group by 1, 2`,
    [casal],
  );
  return rows;
}

/** O que a janela de provocar precisa saber, ou null sem par. */
export async function dadosProvocar(eu: { id: number }, par: { id: number; nome: string } | null) {
  if (!par) return null;
  const [{ restam }, aparelhos] = await Promise.all([minhasProvocacoes(eu.id), aparelhosDe(par.id)]);
  return { par: par.nome, restam, avisa: aparelhos.length > 0 };
}

/* ---------- Resultado do mês ---------- */
/** Se a pessoa ainda não viu o resultado de `mes` e os dois já estavam no jogo. */
export async function faltaVerMes(usuarioId: number, mes: string): Promise<boolean> {
  const { rows } = await banco().query<{ falta: boolean }>(
    `select count(*) = 2 and max(to_char(criado_em ${AQUI}, 'YYYY-MM')) <= $2
            and coalesce(max(mes_visto) filter (where id = $1), '') < $2 as falta from usuarios where casal_id = (select casal_id from usuarios where id = $1)`,
    [usuarioId, mes],
  );
  return rows[0].falta;
}
export async function verMes(usuarioId: number, mes: string): Promise<void> {
  if (!/^\d{4}-\d{2}$/.test(mes)) return;
  await banco().query(
    `update usuarios set mes_visto = $2 where id = $1 and coalesce(mes_visto, '') < $2 and $2 < to_char(now() ${AQUI}, 'YYYY-MM')`,
    [usuarioId, mes],
  );
}

/* ---------- Lembrete ---------- */
export async function lembreteDe(usuarioId: number): Promise<Lembrete | null> {
  const { rows } = await banco().query<Lembrete>("select tipo, dia, hora from lembretes where usuario_id = $1", [usuarioId]);
  return rows[0] ?? null;
}

export async function definirLembrete(usuarioId: number, l: Lembrete | null): Promise<void> {
  if (!l) return void (await banco().query("delete from lembretes where usuario_id = $1", [usuarioId]));
  // Se a hora de hoje já passou, começa no próximo dia.
  await banco().query(
    `insert into lembretes (usuario_id, tipo, dia, hora, tratado_em)
     values ($1, $2, $3, $4::smallint, case when extract(hour from now() ${AQUI}) >= $4::smallint then (now() ${AQUI})::date end)
     on conflict (usuario_id) do update set tipo = excluded.tipo, dia = excluded.dia, hora = excluded.hora, tratado_em = excluded.tratado_em`,
    [usuarioId, l.tipo, l.dia, l.hora],
  );
}

/**
 * Quem deve ser lembrado agora. Marca o dia como resolvido, então repetir a chamada não repete o aviso.
 * Quem já guardou no dia não é lembrado. Dia 31 vale como o último dia nos meses mais curtos.
 */
export async function lembretesDaHora(agora = new Date()): Promise<{ id: number; nome: string }[]> {
  const { rows } = await banco().query<{ id: number; nome: string; guardou: boolean }>(
    `with t as (select $1::timestamptz ${AQUI} as aqui),
     d as (select aqui, aqui::date as hoje, extract(day from date_trunc('month', aqui) + interval '1 month - 1 day')::int as ultimo from t)
     update lembretes l set tratado_em = d.hoje from d, usuarios u
      where u.id = l.usuario_id and l.tratado_em is distinct from d.hoje
        and extract(hour from d.aqui) between l.hora and l.hora + 2
        and case l.tipo when 'dia' then true when 'semana' then l.dia = extract(dow from d.hoje)
                        else least(l.dia, d.ultimo) = extract(day from d.hoje) end
     returning u.id, u.nome, exists (
       select 1 from bolinhas b join cartelas c on c.id = b.cartela_id
        where c.usuario_id = u.id and (b.marcada_em ${AQUI})::date = d.hoje) as guardou`,
    [agora],
  );
  return rows.filter((r) => !r.guardou).map(({ id, nome }) => ({ id, nome }));
}

/** O plano da pessoa para agora, fora de uma página. */
export async function planoDaPessoa(id: number, hoje = hojeAqui()): Promise<Plano | null> {
  const { rows: [u] } = await banco().query<{ casal: number; lado: Lado }>("select casal_id as casal, lado from usuarios where id = $1", [id]);
  if (!u) return null;
  const [objetivo, marcas, saidas, rendeu, escolhas] = await Promise.all([objetivoAtual(u.casal), todasAsMarcas(u.casal), retiradas(u.casal), rendimentos(u.casal), escolhasDeRitmo(u.casal)]);
  return objetivo && planoDe(objetivo, marcas, movimentos(saidas, rendeu), u.lado, ritmosDeAgora(escolhas, [u.lado])[u.lado - 1], hoje);
}

export async function enviarLembretes(): Promise<number> {
  const quem = await lembretesDaHora();
  const foram = await Promise.all(
    quem.map(async ({ id, nome }) => {
      // Sem o plano o lembrete ainda serve: vai com a frase de sempre.
      const plano = await planoDaPessoa(id).catch((e) => { console.error("Conta do lembrete falhou", e); return null; });
      if (plano?.ritmo === "mes" && !plano.resta && !plano.depois) return 0; // o mês já está feito
      const conta = recadoDoPlano(plano);
      await enviar(await aparelhosDe(id), { titulo: `Ô, ${nome}, hoje é dia!`, corpo: conta ? `${conta} Já separou?` : "Seu lugar no pote está guardado. Qual bolinha vai ser hoje?", url: "/" });
      return 1;
    }),
  );
  return foram.filter(Boolean).length;
}

/* ---------- Troféus ---------- */
/** Os já comemorados pela pessoa. */
export async function trofeusErguidos(usuarioId: number): Promise<Set<string>> {
  const { rows } = await banco().query<{ chave: string }>("select chave from trofeus where usuario_id = $1", [usuarioId]);
  return new Set(rows.map((r) => r.chave));
}
export async function erguerTrofeus(usuarioId: number, chaves: string[]): Promise<void> {
  await banco().query("insert into trofeus (usuario_id, chave) select $1, unnest($2::text[]) on conflict do nothing", [usuarioId, CHAVES.filter((c) => chaves.includes(c))]);
}
/** Quando uma bolinha é desmarcada, o troféu que deixou de valer volta a ter cerimônia se for ganho de novo. */
export async function devolverTrofeus(casal: number): Promise<void> {
  const [pessoas, marcas, objetivo, saidas, rendeu, emDupla] = await Promise.all([
    banco().query<{ id: number; lado: Lado }>("select id, lado from usuarios where casal_id = $1", [casal]), todasAsMarcas(casal), objetivoAtual(casal), retiradas(casal), rendimentos(casal), duplas(casal),
  ]);
  await Promise.all(pessoas.rows.map(({ id, lado }) => {
    const valem = trofeusDe(marcas, lado, objetivo, hojeAqui().slice(0, 7), movimentos(saidas, rendeu), emDupla).filter((t) => t.ganhou).map((t) => t.chave);
    return banco().query("delete from trofeus where usuario_id = $1 and chave <> all($2::text[])", [id, valem]);
  }));
}
