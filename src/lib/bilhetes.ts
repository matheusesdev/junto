import { aparelhosDe, enviar } from "./avisos";
import { banco, DO_CASAL, transacao } from "./banco";
import { parceiroDe, travarCasal, type Eu, type Resultado } from "./contas";
import { PARA_OBJETIVO } from "./dinheiro";
import { BILHETE_MAXIMO, PARTES, type Bilhete } from "./marcos";

/** SQL: se os dois já chegaram ao ponto do bilhete `b`, com o casal em $1. Objetivo que ficou para trás foi alcançado por inteiro. */
const CHEGOU = `coalesce((select b.base < o.base or (b.base = o.base and ${PARA_OBJETIVO} - o.base >= ceil(o.valor * b.parte / 100.0)) from objetivo o where o.casal_id = $1), false)`;

/** Os que a pessoa escreveu e os que escreveram para ela. O texto de um lacrado não sai do banco. */
export async function bilhetes(eu: Eu): Promise<Bilhete[]> {
  const { rows } = await banco().query<Bilhete>(
    `select b.id::text, u.lado as de, b.base, b.objetivo, b.parte, to_char(b.escrito_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia,
            x.chegou, b.aberto_em is not null as lido, case when b.de = $2 or x.chegou then b.texto end as texto
       from bilhetes b join usuarios u on u.id = b.de, lateral (select b.aberto_em is not null or ${CHEGOU} as chegou) x
      where u.casal_id = $1 order by b.base, b.parte, u.lado`,
    [eu.casal, eu.id],
  );
  return rows;
}

const limpar = (t: string) => t.replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

export async function escreverBilhete(eu: Eu, d: { base: number; parte: number; texto: string }): Promise<Resultado<{ novo: boolean }>> {
  const texto = limpar(d.texto);
  if (!Number.isInteger(d.base) || !PARTES.some((p) => p === d.parte)) return { ok: false, erro: "Esse ponto do caminho não existe." };
  if (texto.length < 1 || texto.length > BILHETE_MAXIMO) return { ok: false, erro: `Escreva o bilhete, com até ${BILHETE_MAXIMO} letras.` };
  if (!(await parceiroDe(eu.id))) return { ok: false, erro: "Seu par ainda não tem conta." };
  return transacao(async (c) => {
    await travarCasal(c, eu.casal);
    const { rows } = await c.query<{ nome: string; chegou: boolean }>(
      `select o.nome, ${CHEGOU} as chegou from objetivo o, (select $2::int as base, $3::int as parte) b where o.casal_id = $1 and o.base = b.base`,
      [eu.casal, d.base, d.parte],
    );
    if (!rows[0]) return { ok: false, erro: "Vocês já estão em outro objetivo. Feche e abra de novo." };
    if (rows[0].chegou) return { ok: false, erro: "Vocês já chegaram neste ponto. Escreva para o próximo." };
    const r = await c.query<{ novo: boolean }>(
      `insert into bilhetes (de, base, objetivo, parte, texto) values ($1, $2, $3, $4, $5)
       on conflict (de, base, parte) do update set texto = $5, mudado_em = clock_timestamp() where bilhetes.aberto_em is null
       returning xmax = 0 as novo`,
      [eu.id, d.base, rows[0].nome, d.parte, texto],
    );
    return r.rows[0] ? { ok: true, valor: r.rows[0] } : { ok: false, erro: "Este bilhete já foi aberto." };
  });
}

/** Só quem escreveu, e só enquanto está lacrado. */
export async function rasgarBilhete(eu: Eu, id: string): Promise<void> {
  if (/^\d{1,18}$/.test(id)) await banco().query(`delete from bilhetes b where id = $3 and de = $2 and aberto_em is null and not ${CHEGOU}`, [eu.casal, eu.id, id]);
}
export async function abrirBilhete(eu: Eu, id: string): Promise<void> {
  if (/^\d{1,18}$/.test(id)) await banco().query(`update bilhetes b set aberto_em = now() where id = $3 and de <> $2 and de in ${DO_CASAL} and aberto_em is null and ${CHEGOU}`, [eu.casal, eu.id, id]);
}
export async function avisarBilhete(eu: { id: number; nome: string }, parte: number): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `${eu.nome} escreveu um bilhete para você ✉️`, corpo: `Ele só abre quando vocês chegarem a ${parte}% do objetivo.`, url: "/nos-dois#caminho" });
}
