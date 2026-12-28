import { strToU8, zipSync, type Zippable } from "fflate";
import { banco, DO_CASAL } from "./banco";
import { hojeAqui } from "./regras";

/** Onde as cópias ficam, fora do banco. */
export type Cofre = { guardar(nome: string, bytes: Uint8Array): Promise<void>; apagar(nomes: string[]): Promise<void> };
export type Copia = { arquivo: string; dia: string; bytes: number };

/** Na ordem em que voltam: primeiro quem é apontado pelos outros. Sessões e aparelhos ficam de fora: basta entrar de novo. As mensagens do painel também: o Gmail do Juntô já tem todas. */
export const TABELAS = ["casais", "usuarios", "cartelas", "bolinhas", "objetivo", "apostas", "provocacoes", "lembretes", "ritmos", "trofeus", "retiradas", "rendimentos", "conferencias", "marcos", "bilhetes", "meses_em_dupla", "metas_pessoais", "bolinhas_pessoais"] as const;
/** Nenhuma cópia passa disto: é o prazo que a Política de privacidade promete a quem apaga a conta. */
const DIAS = 30;
type FotoNoBanco = { marca: string; tabela: "objetivo" | "marcos"; id: unknown };
const COM_FOTO: ReadonlySet<string> = new Set(["objetivo", "marcos"]);
type Linha = Record<string, unknown>;
const PELA_PESSOA = `t.usuario_id in ${DO_CASAL}`, PELO_AUTOR = `t.de in ${DO_CASAL}`, PELO_CASAL = "t.casal_id = $1";
/** SQL: o que cada tabela tem do casal em $1. Tabela nova sem linha aqui não compila. */
const SO_DO_CASAL: Record<(typeof TABELAS)[number], string> = {
  casais: "t.id = $1", usuarios: PELO_CASAL, objetivo: PELO_CASAL, apostas: PELO_CASAL, marcos: PELO_CASAL, meses_em_dupla: PELO_CASAL,
  cartelas: PELA_PESSOA, lembretes: PELA_PESSOA, ritmos: PELA_PESSOA, trofeus: PELA_PESSOA, retiradas: PELA_PESSOA, rendimentos: PELA_PESSOA, conferencias: PELA_PESSOA,
  bolinhas: `t.cartela_id in (select id from cartelas where usuario_id in ${DO_CASAL})`, provocacoes: PELO_AUTOR, bilhetes: PELO_AUTOR,
  // O par também baixa a cópia do casal, e a meta pessoal é só de quem a criou: ela vai em "Baixar meus dados".
  metas_pessoais: "$1::int is null", bolinhas_pessoais: "$1::int is null",
};

const lugarDaFoto = (marca: string) => `copias/fotos/${marca}.jpg`;
export const lacradoDe = (arquivo: string) => arquivo.replace(/\.zip$/, "-lacrado.json");

const leia = (doCasal: boolean) => `Cópia de segurança do Juntô

${doCasal ? "junto.xlsx     a planilha, para ler e guardar\n" : ""}${doCasal ? "fotos/         a foto da meta do casal e as fotos do caminho\n" : ""}dados.json     tudo o que o Juntô sabe${doCasal ? " de vocês" : ""}, para poder voltar ao que era

Bilhetes ainda lacrados e surpresas que ninguém abriu não aparecem aqui, para não estragar.
Eles ficam guardados à parte, junto com as senhas embaralhadas.
${doCasal ? "Metas pessoais também não: cada um baixa as suas em Baixar meus dados.\n" : "As fotos também ficam à parte, em copias/fotos: dados.json diz qual é a de cada um.\n"}`;

/** Tudo o que há no banco, ou só o que é de um casal, num momento só. O que estragaria surpresa ou não deve circular vai em `lacrado`.
 * A do casal leva as fotos dentro. A de todos leva só o lugar de cada uma, e `fotos` diz quais são e onde estão no banco. */
export async function montarCopia(so?: { casal: number; planilha: Uint8Array }): Promise<{ zip: Uint8Array; lacrado: Uint8Array; fotos: FotoNoBanco[] }> {
  const c = await banco().connect();
  const dados: Record<string, Linha[]> = {};
  try {
    await c.query("begin isolation level repeatable read read only");
    for (const t of TABELAS) dados[t] = (await c.query<{ l: Linha }>(`select ${!so && COM_FOTO.has(t) ? "to_jsonb(t) || jsonb_build_object('foto', md5(t.foto))" : "to_jsonb(t)"} as l from ${t} t${so ? ` where ${SO_DO_CASAL[t]}` : ""}`, so && [so.casal])).rows.map((r) => r.l);
  } finally {
    await c.query("rollback").catch(() => {});
    c.release();
  }
  const zip: Zippable = { "leia-me.txt": strToU8(leia(Boolean(so))), ...(so && { "junto.xlsx": so.planilha }) };
  const fotos = new Map<string, FotoNoBanco>();
  for (const [tabela, nome] of [["objetivo", () => "objetivo"], ["marcos", (l: Linha) => `caminho-${l.base}-${l.parte}`]] as const)
    for (const l of dados[tabela]) {
      if (typeof l.foto !== "string") continue;
      if (!so) {
        fotos.set(l.foto, { marca: l.foto, tabela, id: tabela === "objetivo" ? l.casal_id : l.id });
        l.foto = lugarDaFoto(l.foto);
        continue;
      }
      const arquivo = `fotos/${nome(l)}.jpg`;
      zip[arquivo] = [Buffer.from(l.foto.slice(2), "hex"), { level: 0 }]; // JPEG já é comprimido
      l.foto = arquivo;
    }
  const lacrado: Record<string, Linha[]> = {
    usuarios: dados.usuarios.map(({ id, senha_hash, recuperacao_hash }) => ({ id, senha_hash, recuperacao_hash })),
    bilhetes: dados.bilhetes.filter((b) => !b.aberto_em),
    provocacoes: dados.provocacoes.filter((p) => !p.vista_em),
  };
  dados.usuarios = dados.usuarios.map(({ senha_hash: _s, recuperacao_hash: _r, ...u }) => u);
  if (so) dados.usuarios = dados.usuarios.map(({ email: _e, login: _l, falhas: _f, bloqueado_ate: _b, termos_versao: _v, termos_em: _t, passeio_em: _p, dono: _d, visto_em: _o, avaliar_apos: _a, ...u }) => u); // o par também baixa esta cópia
  dados.bilhetes = dados.bilhetes.filter((b) => b.aberto_em);
  dados.provocacoes = dados.provocacoes.filter((p) => p.vista_em);
  zip["dados.json"] = strToU8(JSON.stringify(dados));
  return { zip: zipSync(zip), lacrado: strToU8(JSON.stringify(lacrado)), fotos: [...fotos.values()] };
}

export async function ultimaCopia(): Promise<Copia | null> {
  const { rows } = await banco().query<Copia>(
    "select arquivo, bytes, to_char(feita_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') as dia from copias order by feita_em desc limit 1",
  );
  return rows[0] ?? null;
}

/** Vale mesmo nos dias sem cópia nova, para nenhuma passar do prazo. */
async function apagarVelhas(cofre: Cofre, agora: Date): Promise<void> {
  const { rows } = await banco().query<{ arquivo: string }>("select arquivo from copias where feita_em < $1::timestamptz - make_interval(days => $2)", [agora, DIAS]);
  if (rows.length) {
    const velhas = rows.map((r) => r.arquivo);
    await cofre.apagar(velhas.flatMap((v) => [v, lacradoDe(v)]));
    await banco().query("delete from copias where arquivo = any($1)", [velhas]);
  }
  // Uma foto trocada ou apagada sai junto com a última cópia que apontava para ela.
  const { rows: soltas } = await banco().query<{ marca: string }>("select marca from copias_fotos where usada_em < $1::timestamptz - make_interval(days => $2)", [agora, DIAS]);
  for (let i = 0; i < soltas.length; i += 100) {
    const marcas = soltas.slice(i, i + 100).map((r) => r.marca);
    await cofre.apagar(marcas.map(lugarDaFoto));
    await banco().query("delete from copias_fotos where marca = any($1)", [marcas]);
  }
}

/** Leva só as fotos que ainda não estão lá, uma por vez, e anota cada uma: se parar no meio, a próxima hora continua daí. */
async function copiarFotos(cofre: Cofre, fotos: FotoNoBanco[], agora: Date): Promise<void> {
  const marcas = fotos.map((f) => f.marca);
  const { rows } = await banco().query<{ marca: string }>("select marca from copias_fotos where marca = any($1)", [marcas]);
  const jaForam = new Set(rows.map((r) => r.marca));
  for (const { marca, tabela, id } of fotos) {
    if (jaForam.has(marca)) continue;
    const { rows: [f] } = await banco().query<{ foto: Buffer }>(`select foto from ${tabela} where ${tabela === "objetivo" ? "casal_id" : "id"} = $1 and md5(foto) = $2`, [id, marca]);
    if (!f) throw new Error("Uma foto mudou enquanto a cópia era feita");
    await cofre.guardar(lugarDaFoto(marca), f.foto);
    await banco().query("insert into copias_fotos (marca, usada_em) values ($1, $2) on conflict (marca) do update set usada_em = $2", [marca, agora]);
  }
  await banco().query("update copias_fotos set usada_em = $2 where marca = any($1)", [marcas, agora]);
}

/** A de todos os casais, uma por dia, na primeira chamada em que houver o que copiar. Se falhar, a próxima hora tenta de novo. */
export async function copiarSeFalta(cofre: Cofre, agora = new Date()): Promise<string | null> {
  await apagarVelhas(cofre, agora);
  const dia = hojeAqui(agora);
  const { rows } = await banco().query<{ falta: boolean }>(
    `select exists (select 1 from cartelas) and not exists (select 1 from copias where to_char(feita_em at time zone 'America/Sao_Paulo', 'YYYY-MM-DD') = $1) as falta`,
    [dia],
  );
  if (!rows[0].falta) return null;
  const arquivo = `copias/${dia}.zip`;
  const { zip, lacrado, fotos } = await montarCopia();
  // As fotos e o lacrado primeiro: só há cópia anotada quando tudo o que ela aponta já chegou.
  await copiarFotos(cofre, fotos, agora);
  await cofre.guardar(lacradoDe(arquivo), lacrado);
  await cofre.guardar(arquivo, zip);
  await banco().query("insert into copias (arquivo, bytes, feita_em) values ($1, $2, $3) on conflict (arquivo) do update set bytes = $2, feita_em = $3", [arquivo, zip.length, agora]);
  return arquivo;
}
