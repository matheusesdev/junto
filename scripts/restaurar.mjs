// Devolve uma cópia de segurança a um banco vazio, já com as tabelas criadas (npm run migrar).
// As fotos vêm do armazenamento privado da Vercel, com a chave dele. Uma cópia de antes de 29/12/2026 traz as fotos dentro e não precisa dela.
// Uso: DATABASE_URL=... BLOB_READ_WRITE_TOKEN=... node scripts/restaurar.mjs 2026-12-26.zip 2026-12-26-lacrado.json
import { readFile } from "node:fs/promises";
import { get } from "@vercel/blob";
import { strFromU8, unzipSync } from "fflate";
import pg from "pg";
import { conexao } from "../src/lib/conexao.mjs";

const ORDEM = ["casais", "usuarios", "cartelas", "bolinhas", "objetivo", "apostas", "provocacoes", "lembretes", "ritmos", "trofeus", "retiradas", "rendimentos", "conferencias", "marcos", "bilhetes", "meses_em_dupla", "metas_pessoais", "bolinhas_pessoais"];

async function doArmazenamento(lugar) {
  const r = await get(lugar, { access: "private", useCache: false });
  if (r?.statusCode !== 200) throw new Error(`Não achei a foto ${lugar}. Nada foi mudado no banco.`);
  return new Uint8Array(await new Response(r.stream).arrayBuffer());
}

/** @param {(lugar: string) => Promise<Uint8Array>} [buscarFoto] */
export async function restaurar(cliente, zip, lacrado, buscarFoto = doArmazenamento) {
  const arquivos = unzipSync(zip);
  const dados = JSON.parse(strFromU8(arquivos["dados.json"]));
  const senhas = new Map(lacrado.usuarios.map((u) => [u.id, u]));
  dados.usuarios = dados.usuarios.map((u) => ({ ...u, ...senhas.get(u.id) }));
  for (const t of ["bilhetes", "provocacoes"]) dados[t] = [...dados[t], ...lacrado[t]];
  for (const t of ["objetivo", "marcos"]) for (const l of dados[t]) if (l.foto) l.foto = "\\x" + Buffer.from(arquivos[l.foto] ?? (await buscarFoto(l.foto))).toString("hex");
  // Cópia de antes de existirem vários casais: era um só, e o número da pessoa era o lado dela.
  if (!dados.casais) {
    dados.casais = [{ id: 1, criado_em: dados.usuarios.map((u) => u.criado_em).sort()[0] }];
    dados.usuarios = dados.usuarios.map((u) => ({ ...u, casal_id: 1, lado: u.id }));
    dados.objetivo = dados.objetivo.map(({ id: _, ...o }) => ({ ...o, casal_id: 1 }));
    for (const t of ["apostas", "marcos", "meses_em_dupla"]) dados[t] = dados[t].map((l) => ({ ...l, casal_id: 1 }));
  }
  await cliente.query("begin");
  try {
    const { rows } = await cliente.query("select count(*)::int as n from usuarios");
    if (rows[0].n) throw new Error("Este banco já tem contas. A cópia só volta para um banco vazio.");
    for (const t of ORDEM) {
      if (!dados[t]?.length) continue;
      const colunas = Object.keys(dados[t][0]).map((c) => `"${c}"`).join(", ");
      await cliente.query(`insert into ${t} (${colunas}) overriding system value select ${colunas} from jsonb_populate_recordset(null::${t}, $1::jsonb)`, [JSON.stringify(dados[t])]);
      const seq = "id" in dados[t][0] && (await cliente.query("select pg_get_serial_sequence($1, 'id') as s", [t])).rows[0].s;
      if (seq) await cliente.query(`select setval($1, (select max(id) from ${t}))`, [seq]);
    }
    await cliente.query("commit");
  } catch (erro) {
    await cliente.query("rollback");
    throw erro;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const cliente = new pg.Client(conexao(process.env.DATABASE_URL));
  await cliente.connect();
  try {
    await restaurar(cliente, await readFile(process.argv[2]), JSON.parse(await readFile(process.argv[3], "utf8")));
    console.log("Cópia devolvida.");
  } finally {
    await cliente.end();
  }
}
