import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { PoolClient } from "pg";
import { banco, transacao } from "./banco";

const derivar = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;
const DIAS_DE_SESSAO = 90;
const FALHAS_ATE_BLOQUEAR = 8;

/** `lado` é 1 ou 2: a cor e a ordem da pessoa nas telas do casal. `id` é da pessoa no sistema inteiro. */
export type Lado = 1 | 2;
export type Usuario = { id: number; nome: string; casal: number; lado: Lado };
/** O bastante para saber quem age e em qual casal. */
export type Eu = Pick<Usuario, "id" | "casal">;
const PESSOA = 'u.id, u.nome, u.casal_id as casal, u.lado';
export type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

const sha = (texto: string) => createHash("sha256").update(texto).digest();
export const hashDoToken = (token: string) => sha(token).toString("hex");

async function gerarHash(senha: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString("hex")}:${(await derivar(senha, sal, 64)).toString("hex")}`;
}

async function confere(senha: string, hash: string): Promise<boolean> {
  const [sal, chave] = hash.split(":").map((p) => Buffer.from(p, "hex"));
  return timingSafeEqual(await derivar(senha, sal, 64), chave);
}

/** Coloca a pessoa num casal que já existe, no lado livre, ou começa um casal novo. Devolve null se ele já tem os dois. */
export async function porNoCasal(c: PoolClient, casal: number | null, d: { nome: string; login: string; senhaHash: string }): Promise<Usuario | null> {
  const doCasal = casal ?? (await c.query<{ id: number }>("insert into casais default values returning id")).rows[0].id;
  await travarCasal(c, doCasal); // duas pessoas entrando ao mesmo tempo
  const { rows } = await c.query<Usuario>(
    `insert into usuarios as u (nome, login, senha_hash, casal_id, lado)
     select $2, $3, $4, $1, min(l) from unnest(array[1, 2]) l
      where not exists (select 1 from usuarios where casal_id = $1 and lado = l) having count(*) > 0
     returning ${PESSOA}`,
    [doCasal, d.nome, d.login, d.senhaHash],
  );
  return rows[0] ?? null;
}

/** Uma mudança de cada vez no que é dos dois, até o fim da transação. Os outros casais não esperam. */
export async function travarCasal(c: PoolClient, casal: number): Promise<void> {
  await c.query("select 1 from casais where id = $1 for no key update", [casal]);
}

/** Por enquanto o código do site só completa o primeiro casal. */
export async function criarConta(d: {
  nome: string;
  login: string;
  senha: string;
  codigo: string;
}): Promise<Resultado<Usuario>> {
  const nome = d.nome.trim();
  const login = d.login.trim().toLowerCase();
  const esperado = process.env.CODIGO_CONVITE;
  if (!esperado) throw new Error("Falta a variável CODIGO_CONVITE");
  if (!timingSafeEqual(sha(d.codigo.trim()), sha(esperado))) return { ok: false, erro: "Código de convite incorreto." };
  if (nome.length < 1 || nome.length > 30) return { ok: false, erro: "Digite seu nome, com até 30 letras." };
  if (!/^[a-z0-9._-]{3,30}$/.test(login))
    return { ok: false, erro: "O usuário precisa ter de 3 a 30 letras ou números, sem espaços nem acentos." };
  if (d.senha.length < 8 || d.senha.length > 200) return { ok: false, erro: "A senha precisa ter pelo menos 8 caracteres." };

  const hash = await gerarHash(d.senha);
  return transacao(async (c) => {
    await c.query("lock table usuarios in share row exclusive mode"); // duas criações ao mesmo tempo
    const { rows } = await c.query<{ login: string; casal: number }>("select login, casal_id as casal from usuarios");
    if (rows.length >= 2) return { ok: false, erro: "As duas contas já foram criadas. Entre com a sua." };
    if (rows.some((u) => u.login === login)) return { ok: false, erro: "Esse usuário já existe. Escolha outro." };
    return { ok: true, valor: (await porNoCasal(c, rows[0]?.casal ?? null, { nome, login, senhaHash: hash }))! };
  });
}

let hashFalso: Promise<string> | undefined;

export async function autenticar(loginDigitado: string, senha: string): Promise<Resultado<Usuario>> {
  const errado = { ok: false, erro: "Usuário ou senha incorretos." } as const;
  if (senha.length > 200) return errado;
  const { rows } = await banco().query<Usuario & { senha_hash: string; bloqueado: boolean }>(
    `select ${PESSOA}, senha_hash, coalesce(bloqueado_ate > now(), false) as bloqueado
       from usuarios u where login = $1`,
    [loginDigitado.trim().toLowerCase()],
  );
  const u = rows[0];
  if (!u) {
    // Gasta o mesmo tempo, para a demora não revelar quais usuários existem.
    await confere(senha, await (hashFalso ??= gerarHash("ninguém")));
    return errado;
  }
  if (u.bloqueado) return { ok: false, erro: "Muitas tentativas erradas. Espere 5 minutos e tente de novo." };
  if (!(await confere(senha, u.senha_hash))) {
    await banco().query(
      `update usuarios set
         falhas = case when falhas + 1 >= $2 then 0 else falhas + 1 end,
         bloqueado_ate = case when falhas + 1 >= $2 then now() + interval '5 minutes' else bloqueado_ate end
       where id = $1`,
      [u.id, FALHAS_ATE_BLOQUEAR],
    );
    return errado;
  }
  await banco().query("update usuarios set falhas = 0, bloqueado_ate = null where id = $1", [u.id]);
  return { ok: true, valor: { id: u.id, nome: u.nome, casal: u.casal, lado: u.lado } };
}

export async function abrirSessao(usuarioId: number): Promise<{ token: string; expiraEm: Date }> {
  const token = randomBytes(32).toString("base64url");
  const expiraEm = new Date(Date.now() + DIAS_DE_SESSAO * 86_400_000);
  await banco().query("delete from sessoes where expira_em < now()");
  await banco().query("insert into sessoes (token_hash, usuario_id, expira_em) values ($1, $2, $3)", [
    hashDoToken(token),
    usuarioId,
    expiraEm,
  ]);
  return { token, expiraEm };
}

export async function usuarioDaSessao(token: string): Promise<Usuario | null> {
  const { rows } = await banco().query<Usuario>(
    `select ${PESSOA} from sessoes s join usuarios u on u.id = s.usuario_id
      where s.token_hash = $1 and s.expira_em > now()`,
    [hashDoToken(token)],
  );
  return rows[0] ?? null;
}

export async function fecharSessao(token: string): Promise<void> {
  await banco().query("delete from sessoes where token_hash = $1", [hashDoToken(token)]);
}

export async function parceiroDe(usuarioId: number): Promise<Usuario | null> {
  const { rows } = await banco().query<Usuario>(
    `select ${PESSOA} from usuarios u join usuarios eu on eu.casal_id = u.casal_id and eu.id <> u.id where eu.id = $1`,
    [usuarioId],
  );
  return rows[0] ?? null;
}

// Sem letras e números que se confundem ao copiar à mão (0 e O, 1, I e L).
const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const limparCodigo = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, "");

/** Código que troca a senha uma vez. Só o resumo dele fica no banco; criar outro cancela o anterior. */
export async function criarRecuperacao(usuarioId: number, senha: string): Promise<Resultado<string>> {
  const { rows } = await banco().query<{ login: string }>("select login from usuarios where id = $1", [usuarioId]);
  const conferida = await autenticar(rows[0].login, senha);
  if (!conferida.ok) return { ok: false, erro: conferida.erro.replace("Usuário ou senha incorretos.", "Senha incorreta.") };
  const codigo = Array.from({ length: 16 }, () => LETRAS[randomInt(LETRAS.length)]).join("");
  await banco().query("update usuarios set recuperacao_hash = $2 where id = $1", [usuarioId, hashDoToken(codigo)]);
  return { ok: true, valor: codigo.match(/.{4}/g)!.join("-") };
}

export async function temRecuperacao(usuarioId: number): Promise<boolean> {
  const { rowCount } = await banco().query("select 1 from usuarios where id = $1 and recuperacao_hash is not null", [usuarioId]);
  return rowCount === 1;
}

/** Troca a senha com o código, gasta o código e sai de todos os aparelhos. */
export async function trocarSenha(d: { login: string; codigo: string; senha: string }): Promise<Resultado<Usuario>> {
  if (d.senha.length < 8 || d.senha.length > 200) return { ok: false, erro: "A senha precisa ter pelo menos 8 caracteres." };
  const login = d.login.trim().toLowerCase();
  const resumo = hashDoToken(limparCodigo(d.codigo.slice(0, 100)));
  const errado = { ok: false, erro: "Usuário ou código incorretos. O código só serve uma vez." } as const;
  const existe = await banco().query("select 1 from usuarios where login = $1 and recuperacao_hash = $2", [login, resumo]);
  if (existe.rowCount !== 1) return errado;
  const hash = await gerarHash(d.senha);
  return transacao(async (c) => {
    const { rows } = await c.query<Usuario>(
      `update usuarios u set senha_hash = $3, recuperacao_hash = null, falhas = 0, bloqueado_ate = null
        where login = $1 and recuperacao_hash = $2 returning ${PESSOA}`,
      [login, resumo, hash],
    );
    if (!rows[0]) return errado;
    await c.query("delete from sessoes where usuario_id = $1", [rows[0].id]);
    return { ok: true, valor: rows[0] };
  });
}
