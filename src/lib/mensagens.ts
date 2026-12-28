import { fotoComMarca, type Foto } from "./foto";
import { banco, transacao } from "./banco";
import { mandar, type Carta } from "./email";
import { podeEnviar } from "./envios";
import type { Assunto, TipoDeMensagem } from "./validar";

/** Acima disto os anexos ficam só no Gmail: o banco gratuito é pequeno e guarda a vida dos casais. */
const PRINTS_NO_BANCO = 80 * 1024 * 1024, VIDEOS_GUARDADOS = 20;
export const RESPOSTA_MAXIMO = 4000;
export const DIAS_DO_VIDEO = 30;

export type Situacao = "nova" | "respondida" | "resolvida";
export type Guardar = { usuarioId: number | null; email: string | null; tipo: TipoDeMensagem; texto: string; tela: string | null; codigo: string | null; aparelho: string; navegador: string; fotos: Buffer[]; video?: { tipo: string; dados: Buffer }; nota?: number; escolhas?: Assunto[] };
/** Guarda o vídeo fora do banco e devolve onde ficou. */
export type GuardarVideo = (v: { tipo: string; dados: Buffer }) => Promise<string>;

export async function guardarMensagem(m: Guardar, guardarVideo?: GuardarVideo): Promise<string> {
  const { rows: [uso] } = await banco().query<{ prints: string; videos: number }>(
    `select (select coalesce(sum(octet_length(foto)), 0) from mensagens_prints) as prints,
            (select count(*)::int from mensagens where video is not null and criada_em > now() - make_interval(days => $1)) as videos`, [DIAS_DO_VIDEO]);
  const cabem = Number(uso.prints) + m.fotos.reduce((a, f) => a + f.length, 0) <= PRINTS_NO_BANCO;
  let video: string | null = null;
  if (m.video && guardarVideo && uso.videos < VIDEOS_GUARDADOS) video = await guardarVideo(m.video).catch((e) => { console.error("Vídeo não guardado", e); return null; });
  return transacao(async (c) => {
    const { rows: [{ id }] } = await c.query<{ id: string }>(
      `insert into mensagens (usuario_id, email, tipo, texto, tela, codigo, aparelho, navegador, video, anexos_fora, nota, escolhas, situacao) values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) returning id`,
      [m.usuarioId, m.email, m.tipo, m.texto, m.tela, m.codigo, m.aparelho, m.navegador, video, (m.fotos.length > 0 && !cabem) || (Boolean(m.video) && !video), m.nota ?? null, m.escolhas ?? [],
        // Nota boa e sem comentário não pede resposta: fica só em Avaliações.
        m.nota && m.nota >= 4 && !m.texto ? "resolvida" : "nova"]);
    if (cabem) for (const [i, foto] of m.fotos.entries()) await c.query("insert into mensagens_prints (mensagem_id, ordem, foto) values ($1, $2, $3)", [id, i, foto]);
    return id;
  });
}

export type NaLista = { id: string; nome: string | null; tipo: TipoDeMensagem; texto: string; aparelho: string; situacao: Situacao; nota: number | null; em: Date; anexos: number; dias: boolean[] | null };
export type Filtro = { situacao: Situacao; tipo?: TipoDeMensagem | null; busca?: string };
const QUEM = "nullif(concat_ws(' ', u.nome, u.sobrenome), '')";

export async function listar({ situacao, tipo, busca }: Filtro): Promise<NaLista[]> {
  const { rows } = await banco().query<NaLista>(
    `select m.id, ${QUEM} as nome, m.tipo, m.texto, m.aparelho, m.situacao, m.nota, m.criada_em as em,
            (select count(*)::int from mensagens_prints p where p.mensagem_id = m.id) + (m.video is not null)::int as anexos,
            case when u.id is not null then array(select exists (select 1 from presencas p where p.usuario_id = u.id and p.dia = d::date)
              from generate_series((now() at time zone 'America/Sao_Paulo')::date - 13, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d order by d) end as dias
       from mensagens m left join usuarios u on u.id = m.usuario_id
      where m.situacao = $1 and ($2::text is null or m.tipo = $2)
        and ($3::text is null or position(lower($3) in lower(concat_ws(' ', m.texto, u.nome, u.sobrenome, u.email, m.email))) > 0)
      order by m.criada_em desc limit 100`, [situacao, tipo ?? null, busca?.trim() || null]);
  return rows;
}

export type Contagem = { nova: number; respondida: number; resolvida: number; semana: number; tipos: Record<TipoDeMensagem, number>; telas: { tela: string; n: number }[]; mes: number; mesRespondidas: number; horas: number | null };
export async function contar(): Promise<Contagem> {
  const [{ rows: [r] }, { rows: telas }] = await Promise.all([
    banco().query(
      `select count(*) filter (where situacao = 'nova')::int as nova, count(*) filter (where situacao = 'respondida')::int as respondida, count(*) filter (where situacao = 'resolvida')::int as resolvida,
              count(*) filter (where criada_em > now() - interval '7 days')::int as semana,
              count(*) filter (where situacao = 'nova' and tipo = 'defeito')::int as defeito, count(*) filter (where situacao = 'nova' and tipo = 'estranho')::int as estranho, count(*) filter (where situacao = 'nova' and tipo = 'ideia')::int as ideia, count(*) filter (where situacao = 'nova' and tipo = 'avaliacao')::int as avaliacao,
              count(*) filter (where criada_em > now() - interval '30 days')::int as mes, count(*) filter (where criada_em > now() - interval '30 days' and (situacao <> 'nova'))::int as "mesRespondidas",
              (select avg(extract(epoch from p.em - m2.criada_em) / 3600)::float from mensagens m2 join lateral (select min(criada_em) as em from respostas where mensagem_id = m2.id) p on p.em is not null where m2.criada_em > now() - interval '30 days') as horas
         from mensagens where not (tipo = 'avaliacao' and nota >= 4 and texto = '')`),
    banco().query<{ tela: string; n: number }>("select coalesce(tela, 'Não informada') as tela, count(*)::int as n from mensagens where tipo <> 'avaliacao' and criada_em > now() - interval '30 days' group by 1 order by 2 desc, 1 limit 4"),
  ]);
  const { defeito, estranho, ideia, avaliacao, ...resto } = r;
  return { ...resto, tipos: { defeito, estranho, ideia, avaliacao }, telas };
}

export type Aberta = Omit<NaLista, "dias" | "anexos"> & { escolhas: Assunto[]; email: string | null; conferido: boolean; tela: string | null; codigo: string | null; navegador: string | null; prints: number; video: boolean; fora: boolean; respostas: { id: string; texto: string; em: Date }[] };
export async function abrir(id: string): Promise<Aberta | null> {
  if (!/^\d{1,15}$/.test(id)) return null;
  const { rows: [m] } = await banco().query<Aberta>(
    `select m.id, ${QUEM} as nome, m.tipo, m.texto, m.aparelho, m.situacao, m.nota, m.escolhas, m.criada_em as em, coalesce(u.email, m.email) as email, u.email is not null as conferido, m.tela, m.codigo, m.navegador,
            (select count(*)::int from mensagens_prints p where p.mensagem_id = m.id) as prints,
            m.video is not null and m.criada_em > now() - make_interval(days => $2) as video, m.anexos_fora as fora,
            coalesce((select json_agg(json_build_object('id', r.id::text, 'texto', r.texto, 'em', r.criada_em) order by r.id) from respostas r where r.mensagem_id = m.id), '[]') as respostas
       from mensagens m left join usuarios u on u.id = m.usuario_id where m.id = $1`, [id, DIAS_DO_VIDEO]);
  return m ? { ...m, respostas: m.respostas.map((r) => ({ ...r, em: new Date(r.em) })) } : null;
}

export async function printDe(id: string, ordem: string, tem: string[] = []): Promise<Foto | null> {
  if (!/^\d{1,15}$/.test(id) || !/^\d$/.test(ordem)) return null;
  return (await banco().query<Foto>(`select ${fotoComMarca(3)} from mensagens_prints where mensagem_id = $1 and ordem = $2`, [id, ordem, tem])).rows[0] ?? null;
}
export async function videoDe(id: string): Promise<string | null> {
  if (!/^\d{1,15}$/.test(id)) return null;
  return (await banco().query<{ video: string | null }>("select video from mensagens where id = $1", [id])).rows[0]?.video ?? null;
}

export async function mudarSituacao(id: string, situacao: Situacao): Promise<boolean> {
  if (!/^\d{1,15}$/.test(id) || !["nova", "respondida", "resolvida"].includes(situacao)) return false;
  return (await banco().query("update mensagens set situacao = $2 where id = $1", [id, situacao])).rowCount === 1;
}

/** Manda a resposta por e-mail e só então a anota. Devolve o que deu errado, ou null. */
export async function responder(id: string, texto: string, enviar: (c: Carta) => Promise<boolean> = mandar): Promise<string | null> {
  const limpo = texto.trim();
  if (!limpo) return "Escreva a resposta.";
  if (limpo.length > RESPOSTA_MAXIMO) return `Cabem até ${RESPOSTA_MAXIMO} letras.`;
  const m = await abrir(id);
  if (!m) return "Essa mensagem não existe mais.";
  if (!m.email) return "Essa pessoa não deixou um e-mail.";
  const nao = await podeEnviar(m.email, true);
  if (nao) return nao;
  const primeiro = m.nome?.split(" ")[0];
  const foi = await enviar({
    para: m.email,
    assunto: "Resposta do Juntô para você",
    linhas: [
      primeiro ? `Oi, ${primeiro}!` : "Oi!",
      ...limpo.split(/\n+/).map((l) => l.trim()).filter(Boolean),
      "Se quiser continuar a conversa, é só responder este e-mail.",
      // O endereço digitado por quem está de fora pode ser de outra pessoa: não repetimos nele o que foi escrito.
      ...(m.nota ? [`Sua avaliação: ${m.nota} de 5 estrelas.`] : []),
      ...(m.conferido && m.texto ? [`Você escreveu: “${m.texto.replace(/\s+/g, " ").slice(0, 300)}${m.texto.length > 300 ? "…" : ""}”`] : []),
    ],
  });
  if (!foi) return "O e-mail não saiu. Tente de novo daqui a pouco.";
  await transacao(async (c) => {
    await c.query("insert into respostas (mensagem_id, texto) values ($1, $2)", [id, limpo]);
    await c.query("update mensagens set situacao = 'respondida' where id = $1", [id]);
  });
  return null;
}
