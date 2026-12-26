import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { banco, transacao } from "./banco";

const derivar = promisify(scrypt) as (senha: string, sal: Buffer, tamanho: number) => Promise<Buffer>;
const DIAS_DE_SESSAO = 90;
const FALHAS_ATE_BLOQUEAR = 8;

export type Usuario = { id: number; nome: string };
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
    const { rows } = await c.query<{ id: number; login: string }>("select id, login from usuarios");
    if (rows.length >= 2) return { ok: false, erro: "As duas contas já foram criadas. Entre com a sua." };
    if (rows.some((u) => u.login === login)) return { ok: false, erro: "Esse usuário já existe. Escolha outro." };
    const id = rows.some((u) => u.id === 1) ? 2 : 1;
    await c.query("insert into usuarios (id, nome, login, senha_hash) values ($1, $2, $3, $4)", [id, nome, login, hash]);
    return { ok: true, valor: { id, nome } };
  });
}

let hashFalso: Promise<string> | undefined;

export async function autenticar(loginDigitado: string, senha: string): Promise<Resultado<Usuario>> {
  const errado = { ok: false, erro: "Usuário ou senha incorretos." } as const;
  if (senha.length > 200) return errado;
  const { rows } = await banco().query<{ id: number; nome: string; senha_hash: string; bloqueado: boolean }>(
    `select id, nome, senha_hash, coalesce(bloqueado_ate > now(), false) as bloqueado
       from usuarios where login = $1`,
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
  return { ok: true, valor: { id: u.id, nome: u.nome } };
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
    `select u.id, u.nome from sessoes s join usuarios u on u.id = s.usuario_id
      where s.token_hash = $1 and s.expira_em > now()`,
    [hashDoToken(token)],
  );
  return rows[0] ?? null;
}

export async function fecharSessao(token: string): Promise<void> {
  await banco().query("delete from sessoes where token_hash = $1", [hashDoToken(token)]);
}

export async function parceiroDe(usuarioId: number): Promise<Usuario | null> {
  const { rows } = await banco().query<Usuario>("select id, nome from usuarios where id <> $1", [usuarioId]);
  return rows[0] ?? null;
}
