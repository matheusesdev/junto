import { sendNotification, WebPushError } from "web-push";
import { banco, transacao } from "./banco";
import { todasAsMarcas } from "./cartelas";
import { hashDoToken, parceiroDe, type Usuario } from "./contas";
import { acabouDeCumprir } from "./desafios";
import { hojeAqui, reais } from "./regras";

/** Segundos sem marcar nada antes de avisar: passa do tempo do "Desfazer" e junta toques seguidos num aviso só. */
export const SILENCIO = 8;
const SITE = "https://usejunto.vercel.app";
// Serviços de aviso dos navegadores. O servidor não envia nada para outros endereços.
const SERVICOS = /^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)+push\.apple\.com|([a-z0-9-]+\.)+notify\.windows\.com)$/;

export type Inscricao = { endpoint: string; p256dh: string; auth: string };
/** `url` é a tela que o toque no aviso abre. */
type Texto = { titulo: string; corpo: string; url?: string };

export function lerInscricao(v: unknown): Inscricao | null {
  const { endpoint, keys } = (v ?? {}) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
  const chave = (c: unknown, bytes: number) => typeof c === "string" && /^[\w-]+=*$/.test(c) && Buffer.from(c, "base64url").length === bytes;
  if (typeof endpoint !== "string" || endpoint.length > 1000 || !URL.canParse(endpoint)) return null;
  const { protocol, hostname, port } = new URL(endpoint);
  if (protocol !== "https:" || port || !SERVICOS.test(hostname)) return null;
  if (!chave(keys?.p256dh, 65) || !chave(keys?.auth, 16)) return null;
  return { endpoint, p256dh: keys!.p256dh as string, auth: keys!.auth as string };
}

export async function guardarAparelho(token: string, i: Inscricao): Promise<void> {
  await banco().query(
    `insert into aparelhos (endpoint, sessao_hash, p256dh, auth) values ($1, $2, $3, $4)
     on conflict (endpoint) do update set sessao_hash = $2, p256dh = $3, auth = $4`,
    [i.endpoint, hashDoToken(token), i.p256dh, i.auth],
  );
}

export async function esquecerAparelho(usuarioId: number, endpoint: string): Promise<void> {
  await banco().query(
    "delete from aparelhos a using sessoes s where s.token_hash = a.sessao_hash and s.usuario_id = $1 and a.endpoint = $2",
    [usuarioId, endpoint],
  );
}

export async function aparelhosDe(usuarioId: number): Promise<Inscricao[]> {
  const { rows } = await banco().query<Inscricao>(
    `select a.endpoint, a.p256dh, a.auth from aparelhos a join sessoes s on s.token_hash = a.sessao_hash
      where s.usuario_id = $1 and s.expira_em > now()`,
    [usuarioId],
  );
  return rows;
}

/**
 * Quanto a pessoa guardou desde o último aviso, ou null se não há o que avisar.
 * Quem marcou há menos de `silencio` segundos ainda está mexendo: o próximo pedido avisa por todos.
 */
export async function novidadeDe(usuarioId: number, silencio = SILENCIO): Promise<number | null> {
  return transacao(async (c) => {
    // Segura a linha: dois pedidos juntos não avisam a mesma bolinha.
    await c.query("select 1 from usuarios where id = $1 for update", [usuarioId]);
    const { rows } = await c.query<{ valor: number }>(
      `with novas as (
         select sum(b.valor)::int as valor, max(b.marcada_em) as ultima
           from bolinhas b join cartelas c on c.id = b.cartela_id join usuarios u on u.id = c.usuario_id
          where u.id = $1 and b.marcada_em > u.avisado_ate
       )
       update usuarios set avisado_ate = novas.ultima from novas
        where id = $1 and novas.ultima <= clock_timestamp() - make_interval(secs => $2)
       returning novas.valor`,
      [usuarioId, silencio],
    );
    return rows[0]?.valor ?? null;
  });
}

export async function enviar(aparelhos: Inscricao[], texto: Texto): Promise<boolean> {
  const { VAPID_PUBLICA: publicKey, VAPID_PRIVADA: privateKey } = process.env;
  if (!publicKey || !privateKey) return false;
  const envios = await Promise.all(
    aparelhos.map(async ({ endpoint, p256dh, auth }) => {
      try {
        await sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(texto), {
          vapidDetails: { subject: SITE, publicKey, privateKey },
          TTL: 86_400,
          urgency: "high",
          timeout: 10_000,
        });
        return true;
      } catch (erro) {
        const codigo = erro instanceof WebPushError ? erro.statusCode : 0;
        // O navegador cancelou a inscrição: não adianta tentar de novo.
        if (codigo === 404 || codigo === 410) await banco().query("delete from aparelhos where endpoint = $1", [endpoint]);
        else console.error("Aviso não enviado", new URL(endpoint).hostname, codigo || (erro as Error).message);
        return false;
      }
    }),
  );
  return envios.some(Boolean);
}

/** Espera a pessoa parar de marcar e conta para o par quanto entrou. */
export async function avisarPar(eu: Usuario): Promise<void> {
  await new Promise((r) => setTimeout(r, SILENCIO * 1000 + 300));
  const valor = await novidadeDe(eu.id);
  const par = valor && (await parceiroDe(eu.id));
  if (!par) return;
  const [aparelhos, marcas] = await Promise.all([aparelhosDe(par.id), todasAsMarcas(eu.casal)]);
  const juntos = marcas.reduce((a, m) => a + m.valor, 0);
  const desafio = acabouDeCumprir(marcas, eu.lado, valor, hojeAqui());
  await enviar(aparelhos, { titulo: `${eu.nome} guardou ${reais(valor)}`, corpo: desafio ? "E com isso vocês cumpriram o desafio da semana! 🎉" : `Juntos, vocês já guardaram ${reais(juntos)}.` });
}

/** Conta para quem convidou que o par chegou. */
export async function avisarChegada(eu: { id: number; nome: string }): Promise<void> {
  const par = await parceiroDe(eu.id);
  if (par) await enviar(await aparelhosDe(par.id), { titulo: `${eu.nome} entrou no Juntô`, corpo: "Agora o pote é de vocês dois.", url: "/nos-dois" });
}

export async function avisarSaida(par: number, nome: string): Promise<void> {
  await enviar(await aparelhosDe(par), { titulo: `${nome} saiu do Juntô`, corpo: "O que é seu continua aí.", url: "/nos-dois" });
}
