import { banco } from "./banco";
import { conferirSenha, hashDoToken, type Resultado } from "./contas";

/** Quem cuida do Juntô. `aberto`: já confirmou a senha neste aparelho. */
export type Dono = { id: number; nome: string; aberto: boolean };
const HORAS = 12;

export async function donoDaSessao(token: string): Promise<Dono | null> {
  const { rows } = await banco().query<Dono>(
    `select u.id, u.nome, coalesce(s.painel_ate > now(), false) as aberto from sessoes s join usuarios u on u.id = s.usuario_id
      where s.token_hash = $1 and s.expira_em > now() and u.dono`, [hashDoToken(token)]);
  return rows[0] ?? null;
}

/** Só a conta não basta: um celular emprestado e destravado não pode abrir o painel. */
export async function abrirPainel(token: string, senha: string): Promise<Resultado<null>> {
  const dono = await donoDaSessao(token);
  if (!dono) return { ok: false, erro: "Não deu para abrir." };
  const r = await conferirSenha(dono.id, senha);
  if (!r.ok) return r;
  await abrirAoEntrar(token);
  return { ok: true, valor: null };
}
/** Quem acabou de entrar pela porta do painel já digitou a senha: não pede outra vez. Só chame logo depois de conferir a senha. */
export async function abrirAoEntrar(token: string): Promise<void> {
  await banco().query("update sessoes s set painel_ate = now() + make_interval(hours => $2) from usuarios u where s.token_hash = $1 and u.id = s.usuario_id and u.dono", [hashDoToken(token), HORAS]);
}
export async function fecharPainel(token: string): Promise<void> {
  await banco().query("update sessoes set painel_ate = null where token_hash = $1", [hashDoToken(token)]);
}
