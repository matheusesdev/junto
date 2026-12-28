import { cache } from "react";
import { aparelhosDe, enviar } from "./avisos";
import { banco, transacao } from "./banco";
import { parceiroDe, travarCasal, type Eu, type Resultado } from "./contas";
import { PARA_OBJETIVO } from "./dinheiro";
import { fotoComMarca, type Foto } from "./foto";
import { fotoValida } from "./jogo";
import { FRASE_MAXIMA, NOMES, PARTES, valorDo, type Marco, type Parte } from "./marcos";
import { linhaUnica, reais } from "./regras";

export const marcos = cache(async (casal: number): Promise<Marco[]> => {
  const { rows } = await banco().query<Marco>(
    `select m.id::text, base, objetivo, parte, u.lado, md5(foto) as foto, frase,
            to_char(m.criado_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia
       from marcos m join usuarios u on u.id = m.usuario_id where m.casal_id = $1 order by base, parte`,
    [casal],
  );
  return rows;
});

export async function fotoDoMarco(casal: number, id: string, tem: string[] = []): Promise<Foto | null> {
  if (!/^\d{1,18}$/.test(id)) return null;
  const { rows } = await banco().query<Foto>(`select ${fotoComMarca(3)} from marcos where id = $2 and casal_id = $1`, [casal, id, tem]);
  return rows[0] ?? null;
}

/** `base` é o objetivo que a pessoa tinha na tela. Sem `foto`, muda só a frase. Devolve se o marco é novo. */
export async function guardarMarco(eu: Eu, d: { base: number; parte: number; foto?: Buffer; frase: string }): Promise<Resultado<{ novo: boolean }>> {
  const parte = PARTES.find((p) => p === d.parte);
  const frase = linhaUnica(d.frase);
  if (!parte) return { ok: false, erro: "Esse ponto do caminho não existe." };
  if (frase.length > FRASE_MAXIMA) return { ok: false, erro: `A frase pode ter até ${FRASE_MAXIMA} letras.` };
  if (d.foto && !fotoValida(d.foto)) return { ok: false, erro: "Não consegui usar essa foto. Tente outra." };
  return transacao(async (c) => {
    // O objetivo não troca enquanto a foto entra.
    await travarCasal(c, eu.casal);
    const { rows } = await c.query<{ nome: string; valor: number; guardado: number; tem: boolean }>(
      `select nome, valor, exists (select 1 from marcos m where m.casal_id = $1 and m.base = o.base and m.parte = $3) as tem,
              ${PARA_OBJETIVO} - base as guardado
         from objetivo o where casal_id = $1 and base = $2`,
      [eu.casal, d.base, parte],
    );
    const o = rows[0];
    if (!o) return { ok: false, erro: "Vocês já estão em outra meta. Feche e abra de novo." };
    if (o.tem && !d.foto) {
      await c.query("update marcos set frase = $4, mudado_em = clock_timestamp() where casal_id = $1 and base = $2 and parte = $3", [eu.casal, d.base, parte, frase]);
      return { ok: true, valor: { novo: false } };
    }
    if (!d.foto) return { ok: false, erro: "Escolha uma foto." };
    const alvo = valorDo(parte, o.valor);
    if (!o.tem && o.guardado < alvo) return { ok: false, erro: `Ainda faltam ${reais(alvo - o.guardado)} para chegar aqui.` };
    await c.query(
      `insert into marcos (base, objetivo, parte, usuario_id, foto, frase, casal_id) values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (casal_id, base, parte) do update set usuario_id = $4, foto = $5, frase = $6, mudado_em = clock_timestamp()`,
      [d.base, o.nome, parte, eu.id, d.foto, frase, eu.casal],
    );
    return { ok: true, valor: { novo: !o.tem } };
  });
}

/** Qualquer um dos dois pode tirar: o álbum é dos dois. */
export async function tirarMarco(casal: number, id: string): Promise<void> {
  if (/^\d{1,18}$/.test(id)) await banco().query("delete from marcos where id = $2 and casal_id = $1", [casal, id]);
}

export async function avisarMarco(eu: { id: number; nome: string }, parte: number): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `${eu.nome} colocou uma foto no caminho 📷`, corpo: `${NOMES[parte as Parte]}. Toque para ver.`, url: "/nos-dois#caminho" });
}

/* ---------- Comemoração ---------- */
export async function marcoVisto(usuarioId: number): Promise<number> {
  const { rows } = await banco().query<{ v: string | null }>("select marco_visto as v from usuarios where id = $1", [usuarioId]);
  return Number(rows[0]?.v ?? 0);
}
export async function verMarco(usuarioId: number, ordem: number): Promise<void> {
  if (!Number.isSafeInteger(ordem) || ordem < 1) return;
  await banco().query("update usuarios set marco_visto = greatest(coalesce(marco_visto, 0), $2::bigint) where id = $1", [usuarioId, ordem]);
}
