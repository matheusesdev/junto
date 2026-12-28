import { cache } from "react";
import { banco, DO_CASAL, transacao } from "./banco";
import { hashDoToken, type Resultado } from "./contas";
import { REGUA } from "./divisao";
import { gerarBolinhas, validarMeta } from "./regras";
import { comRitmo } from "./ritmo";
import { escolhasDeRitmo } from "./ritmos";
import type { MarcaCompleta } from "./trofeus";

export type Bolinha = { id: string; valor: number; marcada: boolean };
export type Cartela = { id: string; numero: number; meta: number; bolinhas: Bolinha[] };
export type Registro = { id: string; lado: number; valor: number; quando: Date };

export async function cartelaAtual(usuarioId: number): Promise<Cartela | null> {
  const { rows } = await banco().query<{ id: string; numero: number; meta: number; bolinhas: Bolinha[] }>(
    `select c.id::text, c.numero, c.meta,
            json_agg(json_build_object('id', b.id::text, 'valor', b.valor, 'marcada', b.marcada_em is not null)
                     order by b.posicao) as bolinhas
       from cartelas c join bolinhas b on b.cartela_id = c.id
      where c.usuario_id = $1
      group by c.id order by c.numero desc limit 1`,
    [usuarioId],
  );
  return rows[0] ?? null;
}

/** Cria a primeira cartela, a próxima (se a atual está completa) ou troca a que ainda está em branco. */
export async function criarCartela(usuarioId: number, meta: number): Promise<Resultado<null>> {
  const erro = validarMeta(meta);
  if (erro) return { ok: false, erro };
  return transacao(async (c) => {
    // Segura a linha do usuário: um toque duplo não cria duas cartelas.
    await c.query("select 1 from usuarios where id = $1 for update", [usuarioId]);
    const { rows } = await c.query<{ id: string; numero: number; total: number; marcadas: number }>(
      `select c.id::text, c.numero, count(*)::int as total, count(b.marcada_em)::int as marcadas
         from cartelas c join bolinhas b on b.cartela_id = c.id
        where c.usuario_id = $1 group by c.id order by c.numero desc limit 1`,
      [usuarioId],
    );
    const atual = rows[0];
    let numero = 1;
    if (atual) {
      if (atual.marcadas === 0) {
        await c.query("delete from cartelas where id = $1", [atual.id]);
        numero = atual.numero;
      } else if (atual.marcadas === atual.total) {
        numero = atual.numero + 1;
      } else {
        return { ok: false, erro: "Complete a cartela atual antes de começar outra." };
      }
    }
    const nova = await c.query<{ id: string }>(
      "insert into cartelas (usuario_id, numero, meta) values ($1, $2, $3) returning id",
      [usuarioId, numero, meta],
    );
    await c.query(
      `insert into bolinhas (cartela_id, posicao, valor)
       select $1, posicao, valor from unnest($2::int[]) with ordinality as t (valor, posicao)`,
      [nova.rows[0].id, gerarBolinhas(meta)],
    );
    return { ok: true, valor: null };
  });
}

/**
 * Marca ou desmarca uma bolinha da cartela atual do próprio usuário.
 * Repetir o mesmo pedido não muda nada: a data da primeira marcação fica.
 */
export async function definirMarca(usuarioId: number, bolinhaId: string, marcada: boolean): Promise<boolean> {
  if (!/^\d{1,18}$/.test(bolinhaId)) return false;
  const { rowCount } = await banco().query(
    `update bolinhas set marcada_em = case when $3 then coalesce(marcada_em, now()) end,
            regua = case when $3 then case when marcada_em is null then ${REGUA} else regua end end
      where id = $2 and cartela_id =
        (select id from cartelas where usuario_id = $1 order by numero desc limit 1)`,
    [usuarioId, bolinhaId, marcada],
  );
  return rowCount === 1;
}

/** Marca ou desmarca várias de uma vez: ou todas mudam, ou nenhuma. */
export async function definirMarcas(usuarioId: number, ids: string[], marcada: boolean): Promise<boolean> {
  const unicos = [...new Set(ids)];
  if (!unicos.length || unicos.length > 1000 || !unicos.every((id) => /^\d{1,18}$/.test(id))) return false;
  return transacao(async (c) => {
    const { rowCount } = await c.query(
      `update bolinhas set marcada_em = case when $3 then now() end, regua = case when $3 then ${REGUA} end
        where id = any($2::bigint[]) and (marcada_em is null) = $3 and cartela_id =
          (select id from cartelas where usuario_id = $1 order by numero desc limit 1)`,
      [usuarioId, unicos, marcada],
    );
    if (rowCount !== unicos.length) throw new Mudou();
    return true;
  }).catch((e) => { if (e instanceof Mudou) return false; throw e; });
}
class Mudou extends Error {}

/** Tudo o que o casal marcou, do mais antigo ao mais novo. */
export const todasAsMarcas = cache(async (casal: number): Promise<MarcaCompleta[]> => {
  const [{ rows }, escolhas] = await Promise.all([banco().query<MarcaCompleta>(
    `select u.lado, b.valor, c.numero, coalesce(b.regua, c.meta) as meta,
            to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia,
            to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'HH24:MI') as hora,
            sum(b.valor) over (partition by c.id order by b.marcada_em, b.id)::float8 / c.meta as parte
       from bolinhas b join cartelas c on c.id = b.cartela_id join usuarios u on u.id = c.usuario_id
      where u.casal_id = $1 and b.marcada_em is not null order by b.marcada_em, b.id`,
    [casal],
  ), escolhasDeRitmo(casal)]);
  return comRitmo(rows, escolhas);
});

export async function ultimosRegistros(casal: number, limite = 15): Promise<Registro[]> {
  const { rows } = await banco().query<Registro>(
    `select b.id::text, u.lado, b.valor, b.marcada_em as quando
       from bolinhas b join cartelas c on c.id = b.cartela_id join usuarios u on u.id = c.usuario_id
      where u.casal_id = $1 and b.marcada_em is not null order by b.marcada_em desc, b.id desc limit $2`,
    [casal, limite],
  );
  return rows;
}

/** As últimas bolinhas que estão no pote, da mais antiga para a mais nova, e quantas há. Uma retirada leva as mais antigas.
 * Cada rendimento é uma bolinha do dono 3, com id negativo para não se confundir com as outras. */
export async function bolinhasNoPote(casal: number, limite: number): Promise<{ bolinhas: { id: string; valor: number; dono: number }[]; quantas: number }> {
  const { rows } = await banco().query<{ id: string; valor: number; dono: number; quantas: number }>(
    `with m as (
       select id, valor, dono, marcada_em, sum(valor) over (order by marcada_em, id) as ate from (
         select b.id, b.valor::int, u.lado as dono, b.marcada_em
           from bolinhas b join cartelas c on c.id = b.cartela_id join usuarios u on u.id = c.usuario_id
          where u.casal_id = $1 and b.marcada_em is not null
         union all select -id, valor, 3, criado_em from rendimentos where usuario_id in ${DO_CASAL}) t)
     select id::text, valor, dono, count(*) over ()::int as quantas from m
      where ate > (select coalesce(sum(valor), 0) from retiradas where usuario_id in ${DO_CASAL}) order by marcada_em desc, m.id desc limit $2`,
    [casal, limite],
  );
  return { bolinhas: rows.map(({ id, valor, dono }) => ({ id, valor, dono })).reverse(), quantas: rows[0]?.quantas ?? 0 };
}

/** Só do casal: o que os outros fazem não muda nada aqui. Muda sempre que algo na tela dos dois pode ter mudado. O dia entra porque o ranking vira com ele.
 * A conta fica em `versao_do_casal`, no banco (sql/018_versao.sql): dado novo que apareça na tela dos dois entra lá. */
export async function versao(casal: number): Promise<string> {
  return (await banco().query<{ v: string }>("select versao_do_casal($1) as v", [casal])).rows[0].v;
}

/** A pergunta de quem está com a tela aberta, numa ida só ao banco. `presenca`: já faz um minuto que não é anotada. Null: a sessão acabou. */
export async function novidades(token: string): Promise<{ id: number; versao: string; presenca: boolean } | null> {
  const { rows } = await banco().query<{ id: number; versao: string; presenca: boolean }>(
    `select u.id, versao_do_casal(u.casal_id) as versao, u.visto_em is null or u.visto_em < now() - interval '1 minute' as presenca
       from sessoes s join usuarios u on u.id = s.usuario_id where s.token_hash = $1 and s.expira_em > now()`, [hashDoToken(token)]);
  return rows[0] ?? null;
}

/** Se a pessoa já montou cartela e se já guardou hoje, para o mascote saber quando e o que pedir. */
export async function situacaoDe(usuarioId: number): Promise<{ temCartela: boolean; guardouHoje: boolean }> {
  const { rows } = await banco().query<{ temCartela: boolean; guardouHoje: boolean }>(
    `select exists (select 1 from cartelas where usuario_id = $1) as "temCartela",
            exists (select 1 from bolinhas b join cartelas c on c.id = b.cartela_id
                     where c.usuario_id = $1 and (b.marcada_em at time zone 'America/Sao_Paulo')::date
                                               = (now() at time zone 'America/Sao_Paulo')::date) as "guardouHoje"`,
    [usuarioId],
  );
  return rows[0];
}

/** As marcas e as cartelas: a base da planilha e do PDF. */
export async function historico(casal: number) {
  const [registros, cartelas] = await Promise.all([
    todasAsMarcas(casal),
    banco().query<{ lado: number; numero: number; meta: number }>(
      `select u.lado, c.numero, c.meta from cartelas c join usuarios u on u.id = c.usuario_id where u.casal_id = $1 order by u.lado, c.numero`,
      [casal],
    ),
  ]);
  return { registros, cartelas: cartelas.rows };
}
