import pg from "pg";

const guardado = globalThis as unknown as { pool?: pg.Pool };

export function banco(): pg.Pool {
  if (!guardado.pool) {
    if (!process.env.DATABASE_URL) throw new Error("Falta a variável DATABASE_URL");
    guardado.pool = new pg.Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      connectionTimeoutMillis: 10_000,
    });
    // Sem isto, uma conexão ociosa derrubada pelo banco encerraria o processo.
    guardado.pool.on("error", (erro) => console.error("Conexão ociosa com o banco caiu", erro.message));
  }
  return guardado.pool;
}

export async function transacao<T>(fazer: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await banco().connect();
  try {
    await c.query("begin");
    const resultado = await fazer(c);
    await c.query("commit");
    return resultado;
  } catch (erro) {
    await c.query("rollback").catch(() => {});
    throw erro;
  } finally {
    c.release();
  }
}
