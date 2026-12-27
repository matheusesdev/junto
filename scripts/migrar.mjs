import { readdir, readFile } from "node:fs/promises";
import pg from "pg";
import { conexao } from "../src/lib/conexao.mjs";

const pasta = new URL("../sql/", import.meta.url);
const cliente = new pg.Client(conexao(process.env.DATABASE_URL));
await cliente.connect();
for (const arquivo of (await readdir(pasta)).sort()) {
  await cliente.query(await readFile(new URL(arquivo, pasta), "utf8"));
  console.log(`${arquivo}: ok`);
}
await cliente.end();
