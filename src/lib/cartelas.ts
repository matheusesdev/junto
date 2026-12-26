import { banco, transacao } from "./banco";
import type { Resultado } from "./contas";
import { gerarBolinhas, validarMeta, type Marca } from "./regras";

export type Bolinha = { id: string; valor: number; marcada: boolean };
export type Cartela = { id: string; numero: number; meta: number; bolinhas: Bolinha[] };
export type Registro = { id: string; usuarioId: number; valor: number; quando: Date };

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
    `update bolinhas set marcada_em = case when $3 then coalesce(marcada_em, now()) end
      where id = $2 and cartela_id =
        (select id from cartelas where usuario_id = $1 order by numero desc limit 1)`,
    [usuarioId, bolinhaId, marcada],
  );
  return rowCount === 1;
}

export async function todasAsMarcas(): Promise<Marca[]> {
  const { rows } = await banco().query<Marca>(
    `select c.usuario_id as "usuarioId", b.valor,
            to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia
       from bolinhas b join cartelas c on c.id = b.cartela_id
      where b.marcada_em is not null`,
  );
  return rows;
}

export async function totais(): Promise<Map<number, number>> {
  const { rows } = await banco().query<{ id: number; total: number }>(
    `select c.usuario_id as id, sum(b.valor)::int as total
       from bolinhas b join cartelas c on c.id = b.cartela_id
      where b.marcada_em is not null group by c.usuario_id`,
  );
  return new Map(rows.map((r) => [r.id, r.total]));
}

export async function ultimosRegistros(limite = 15): Promise<Registro[]> {
  const { rows } = await banco().query<Registro>(
    `select b.id::text, c.usuario_id as "usuarioId", b.valor, b.marcada_em as quando
       from bolinhas b join cartelas c on c.id = b.cartela_id
      where b.marcada_em is not null order by b.marcada_em desc, b.id desc limit $1`,
    [limite],
  );
  return rows;
}

/** As últimas bolinhas marcadas pelos dois, da mais antiga para a mais nova, e quantas existem ao todo. */
export async function bolinhasNoPote(limite: number): Promise<{ bolinhas: { id: string; valor: number; dono: number }[]; quantas: number }> {
  const { rows } = await banco().query<{ id: string; valor: number; dono: number; quantas: number }>(
    `select b.id::text, b.valor, c.usuario_id as dono, count(*) over ()::int as quantas
       from bolinhas b join cartelas c on c.id = b.cartela_id
      where b.marcada_em is not null order by b.marcada_em desc, b.id desc limit $1`,
    [limite],
  );
  return { bolinhas: rows.map(({ id, valor, dono }) => ({ id, valor, dono })).reverse(), quantas: rows[0]?.quantas ?? 0 };
}

/** Muda sempre que algo na tela dos dois pode ter mudado. O dia entra porque o ranking vira com ele. */
export async function versao(): Promise<string> {
  const { rows } = await banco().query<{ v: string }>(
    `select concat_ws('-',
              (select count(*) from usuarios), (select coalesce(max(id), 0) from cartelas),
              (select coalesce(max(id), 0) from provocacoes), (select count(vista_em) from provocacoes),
              (select extract(epoch from mudado_em) from objetivo), (select extract(epoch from max(mudada_em)) from apostas),
              count(*), sum(valor), extract(epoch from max(marcada_em)),
              to_char(now() at time zone 'America/Sao_Paulo', 'YYYYMMDD')) as v
       from bolinhas where marcada_em is not null`,
  );
  return rows[0].v;
}

/** Se a pessoa já montou cartela e se já guardou hoje, para a carinha saber quando e o que pedir. */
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

/** De 0 a 1, quanto da melhor cartela de cada pessoa já foi guardado. */
export async function melhoresCartelas(): Promise<Map<number, number>> {
  const { rows } = await banco().query<{ id: number; parte: number }>(
    `select usuario_id as id, max(parte)::float8 as parte
       from (select c.usuario_id, coalesce(sum(b.valor) filter (where b.marcada_em is not null), 0)::numeric / c.meta as parte
               from cartelas c join bolinhas b on b.cartela_id = c.id group by c.id) t
      group by usuario_id`,
  );
  return new Map(rows.map((r) => [r.id, r.parte]));
}

/** Tudo o que está marcado, do mais antigo ao mais novo, e as cartelas: a base da planilha e do PDF. */
export async function historico() {
  const [registros, cartelas] = await Promise.all([
    banco().query<Marca & { hora: string; numero: number }>(
      `select c.usuario_id as "usuarioId", b.valor, c.numero,
              to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia,
              to_char(b.marcada_em at time zone 'America/Sao_Paulo', 'HH24:MI') as hora
         from bolinhas b join cartelas c on c.id = b.cartela_id
        where b.marcada_em is not null order by b.marcada_em, b.id`,
    ),
    banco().query<{ usuarioId: number; numero: number; meta: number }>(
      `select usuario_id as "usuarioId", numero, meta from cartelas order by usuario_id, numero`,
    ),
  ]);
  return { registros: registros.rows, cartelas: cartelas.rows };
}
