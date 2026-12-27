import { transacao } from "@/lib/banco";
import { gerarHash, porNoCasal, type Usuario } from "@/lib/contas";

/** Põe uma pessoa no banco sem passar pelo cadastro. A senha é sempre a mesma. */
export const SENHA = "senha-boa-1";
let hash: Promise<string> | undefined;
export async function pessoa(nome: string, casal: number | null, d: { email?: string } = {}): Promise<Usuario> {
  const senhaHash = await (hash ??= gerarHash(SENHA));
  return (await transacao((c) => porNoCasal(c, casal, { nome, login: nome.toLowerCase(), senhaHash, ...d })))!;
}
