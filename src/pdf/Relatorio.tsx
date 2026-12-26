import path from "node:path";
import { Circle, Defs, Document, Font, G, Image, Line, LinearGradient, Page, Path, RadialGradient, Rect, Stop, StyleSheet, Svg, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { PALAVRA } from "@/lib/marca";
import { milhar, mostrarPorcento, nomeDoMes } from "@/lib/regras";
import { diaCurto, mesCurto, type Relatorio as Dados } from "@/lib/relatorio";

const TINTA = "#1f1c18", APAGADO = "#6f685e", ACENTO = "#a5662a", SUAVE = "#efdfcb", PAPEL = "#f5f2ec", LINHA = "#ddd6cb";
const CORES = [ACENTO, TINTA];
const reais = (n: number) => `R$ ${milhar(Math.round(n))}`;
const plural = (n: number, um: string, varios: string) => `${milhar(n)} ${n === 1 ? um : varios}`;
/** As letras do PDF não têm emoji, e um nome de objetivo pode ter. */
const limpo = (s: string) => s.replace(/[^\u0020-\u00ff\u0152\u0153\u2013\u2014\u2018-\u201e\u2022\u2026\u20ac]/g, "").replace(/ {2,}/g, " ").trim();

// TTF de propósito: o gerador de PDF não consegue recortar as letras em woff2.
const letra = (arquivo: string) => path.join(process.cwd(), "src/pdf/letras", `${arquivo}.ttf`);
Font.register({ family: "Oswald", fontWeight: 600, src: letra("Oswald-600") });
Font.register({ family: "Jakarta", fonts: [{ fontWeight: 400, src: letra("Jakarta-400") }, { fontWeight: 700, src: letra("Jakarta-700") }] });
Font.registerHyphenationCallback((palavra) => [palavra]);

const e = StyleSheet.create({
  pagina: { padding: 32, paddingBottom: 44, fontFamily: "Jakarta", fontSize: 10, color: TINTA, backgroundColor: "#ffffff" },
  lado: { flexDirection: "row", gap: 12 },
  cartao: { backgroundColor: PAPEL, borderRadius: 12, padding: 14 },
  h2: { fontFamily: "Oswald", fontWeight: 600, fontSize: 14, lineHeight: 1.45, marginBottom: 6 },
  nota: { color: APAGADO, fontSize: 9 },
  forte: { fontWeight: 700 },
  linha: { flexDirection: "row", alignItems: "center", borderBottomWidth: 0.7, borderBottomColor: LINHA, paddingVertical: 5 },
  rodape: { position: "absolute", left: 32, right: 32, bottom: 20, flexDirection: "row", justifyContent: "space-between", color: APAGADO, fontSize: 8 },
});

const Rodape = () => (
  <View style={e.rodape} fixed>
    <Text>Juntô</Text>
    <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
  </View>
);

function Carinha() {
  return (
    <Svg viewBox="0 60 660 660" style={{ width: 62, height: 62 }}>
      <Defs>
        <RadialGradient id="corpo" cx="0.4" cy="0.25" r="0.8"><Stop offset="0" stopColor="#fff08a" /><Stop offset="0.45" stopColor="#ffdf48" /><Stop offset="0.75" stopColor="#fdb92a" /><Stop offset="1" stopColor="#ee8d12" /></RadialGradient>
        <LinearGradient id="mao" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#ffe46a" /><Stop offset="1" stopColor="#f1960f" /></LinearGradient>
      </Defs>
      <Path d="M66 392C22 412 2 462 4 516c3 74 54 124 118 124 34 0 60-8 78-26l30-180Z" fill="url('#mao')" />
      <Path d="M62 385C62 205 190 90 342 90s280 125 280 285c0 128-82 226-192 260-58 18-98 33-145 33-80 0-130-66-130-148 0-60-93-60-93-135Z" fill="url('#corpo')" />
      <G stroke="#7a3c0c" strokeWidth={17} strokeLinecap="round" fill="none">
        <Path d="M385 268c18-26 46-34 70-22" /><Path d="M548 246c20-8 40 2 50 22" />
        <Path d="M400 372c14-38 74-38 92 0" /><Path d="M540 368c10-32 52-32 64 0" />
      </G>
      <Path d="M452 420c14 66 84 70 104 4 -30 10-74 8-104-4Z" fill="#7c2d12" />
    </Svg>
  );
}

const Palavra = () => (
  <Svg viewBox={PALAVRA.caixa.join(" ")} style={{ width: 105, height: 40, marginBottom: 3 }}>
    {PALAVRA.tracos.map((t) => <Path key={t.d} d={t.d} fill="none" stroke={t.tom === "tinta" ? TINTA : ACENTO} strokeWidth={t.peso} strokeLinejoin="round" />)}
    {PALAVRA.bolas.map((b) => <Circle key={b.x} cx={b.x} cy={b.y} r={b.r} fill={b.tom === "tinta" ? TINTA : ACENTO} />)}
  </Svg>
);

const Barra = ({ partes, altura = 10 }: { partes: { parte: number; cor: string }[]; altura?: number }) => (
  <View style={{ flexDirection: "row", height: altura, borderRadius: altura / 2, backgroundColor: "#e4dccf", overflow: "hidden" }}>
    {partes.map((p, i) => <View key={i} style={{ width: `${Math.min(1, p.parte) * 100}%`, backgroundColor: p.cor }} />)}
  </View>
);

const Legenda = ({ nomes }: { nomes: string[] }) => (
  <View style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
    {nomes.map((n, i) => (
      <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: CORES[i] }} /><Text style={{ fontSize: 9 }}>{n}</Text>
      </View>
    ))}
  </View>
);

/** Colunas empilhadas, com o total escrito em cima de cada uma. */
function Colunas({ itens, altura }: { itens: { nome: string; valores: [number, number] }[]; altura: number }) {
  const maior = Math.max(1, ...itens.map((x) => x.valores[0] + x.valores[1]));
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: itens.length > 8 ? 5 : 9 }}>
      {itens.map((x) => {
        const soma = x.valores[0] + x.valores[1];
        return (
          <View key={x.nome} style={{ flex: 1, alignItems: "center" }}>
            <Text style={{ fontSize: 7.5, marginBottom: 2 }}>{soma ? milhar(soma) : ""}</Text>
            <View style={{ width: "100%", maxWidth: 40, borderTopLeftRadius: 3, borderTopRightRadius: 3, overflow: "hidden" }}>
              <View style={{ height: (x.valores[1] / maior) * altura, backgroundColor: TINTA }} />
              <View style={{ height: (x.valores[0] / maior) * altura, backgroundColor: ACENTO }} />
            </View>
            <View style={{ width: "100%", borderTopWidth: 0.7, borderTopColor: LINHA, paddingTop: 3, alignItems: "center" }}><Text style={{ fontSize: 7.5, color: APAGADO }}>{x.nome}</Text></View>
          </View>
        );
      })}
    </View>
  );
}

function Crescendo({ meses }: { meses: Dados["meses"] }) {
  const L = 500, A = 72, maior = Math.max(1, meses[meses.length - 1].acumulado);
  // Com um mês só, a linha sai do zero até ele.
  const pontos = (meses.length > 1 ? meses.map((m) => m.acumulado) : [0, meses[0].acumulado]).map((v, i, t) => [4 + (i / (t.length - 1)) * (L - 8), A - 4 - (v / maior) * (A - 12)]);
  const linha = pontos.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [fx, fy] = pontos[pontos.length - 1];
  return (
    <View>
      <Svg viewBox={`0 0 ${L} ${A}`} style={{ width: "100%", height: 72 }}>
        <Path d={`${linha} L${fx} ${A - 4} L4 ${A - 4} Z`} fill={SUAVE} />
        <Line x1={0} x2={L} y1={A - 4} y2={A - 4} stroke={LINHA} strokeWidth={0.7} />
        <Path d={linha} stroke={ACENTO} strokeWidth={2.2} strokeLinejoin="round" fill="none" />
        <Circle cx={fx} cy={fy} r={4} fill={ACENTO} />
      </Svg>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Text style={e.nota}>{meses.length > 1 ? `${mesCurto(meses[0].mes)}: ${reais(meses[0].acumulado)}` : "Começo"}</Text>
        <Text style={[e.nota, e.forte, { color: TINTA }]}>{mesCurto(meses[meses.length - 1].mes)}: {reais(meses[meses.length - 1].acumulado)}</Text>
      </View>
    </View>
  );
}

const Numero = ({ nome, valor, sub }: { nome: string; valor: string; sub: string }) => (
  <View style={[e.cartao, { flex: 1, padding: 11 }]}>
    <Text style={e.nota}>{nome}</Text>
    <Text style={{ fontFamily: "Oswald", fontWeight: 600, fontSize: 19, lineHeight: 1.5 }}>{valor}</Text>
    <Text style={e.nota}>{sub}</Text>
  </View>
);
const Bloco = ({ titulo, children, largo }: { titulo: string; children: ReactNode; largo?: boolean }) => (
  <View style={[e.cartao, largo ? {} : { flex: 1 }]} wrap={false}><Text style={e.h2}>{titulo}</Text>{children}</View>
);

const POR_COLUNA = 46;

export function Relatorio({ dados: r, foto }: { dados: Dados; foto: Buffer | null }) {
  const nomes = r.pessoas.map((p) => limpo(p.nome) || `Pessoa ${p.id}`);
  // Nas tabelas apertadas vai só o primeiro nome, a não ser que os dois sejam iguais.
  const primeiros = nomes.map((n) => n.split(" ")[0]);
  const curtos = (primeiros[0] === primeiros[1] ? nomes : primeiros).map((n) => (n.length > 14 ? `${n.slice(0, 13)}…` : n));
  const parte = (k: number) => (r.total ? r.pessoas[k].total / r.total : 0);
  const { lider, pontos, disputas } = r.placar;
  const o = r.objetivo;
  const doze = r.meses.slice(-12);
  const passados = r.meses.filter((m) => m.encerrado && m.total).reverse();
  const maiorQuantia = Math.max(1, ...r.valores.flatMap((v) => v.quantas));
  const DISPUTAS = { total: ["Mais da própria meta", mostrarPorcento], dias: ["Guardou em mais dias", (n: number) => plural(n, "dia", "dias")], semanas: ["Mais semanas seguidas", (n: number) => plural(n, "semana", "semanas")], maiorDia: ["Maior parte num só dia", mostrarPorcento] } as const;
  const registros = [...r.registros].reverse();
  const colunas = Array.from({ length: Math.ceil(registros.length / POR_COLUNA) }, (_, i) => registros.slice(i * POR_COLUNA, (i + 1) * POR_COLUNA));
  const folhas = Array.from({ length: Math.ceil(colunas.length / 2) }, (_, i) => colunas.slice(i * 2, i * 2 + 2));
  const data = `${Number(r.hoje.slice(8))} de ${nomeDoMes(r.hoje.slice(0, 7)).toLowerCase()}`;

  return (
    <Document title="Juntô" author="Juntô" language="pt-BR">
      <Page size="A4" style={[e.pagina, { gap: 10 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Carinha />
          <View style={{ flex: 1 }}>
            <Palavra />
            <Text style={{ color: APAGADO, fontSize: 11, maxLines: 1, textOverflow: "ellipsis" }}>{nomes[0]} e {nomes[1]}, {data}</Text>
          </View>
        </View>

        <View style={{ backgroundColor: TINTA, color: PAPEL, borderRadius: 12, paddingVertical: 14, paddingHorizontal: 18 }}>
          <Text style={{ fontSize: 11 }}>Juntos, vocês guardaram</Text>
          <Text style={{ fontFamily: "Oswald", fontWeight: 600, fontSize: 38, lineHeight: 1.5 }}>{reais(r.total)}</Text>
          <Barra partes={[{ parte: parte(0), cor: "#d58a45" }, { parte: parte(1), cor: "#f5f2ec" }]} altura={12} />
          <View style={{ flexDirection: "row", gap: 16, marginTop: 6 }}>
            {r.pessoas.map((p, k) => (
              <View key={p.id} style={{ flex: 1, color: k ? PAPEL : "#e9a868", textAlign: k ? "right" : "left" }}>
                <Text style={{ fontWeight: 700, maxLines: 1, textOverflow: "ellipsis" }}>{nomes[k]}</Text>
                <Text>{reais(p.total)}, {k ? 100 - Math.round(parte(0) * 100) - (r.total ? 0 : 100) : Math.round(parte(0) * 100)}%</Text>
              </View>
            ))}
          </View>
          {r.retiradas.length + r.rendimentos.length > 0 && <Text style={{ marginTop: 6 }}>{r.rendeu > 0 && `O dinheiro rendeu ${reais(r.rendeu)}. `}{r.retiradas.length > 0 && `Saíram ${reais(r.retiradas.reduce((a, x) => a + x.valor, 0))} em retiradas. `}No pote agora: <Text style={{ fontWeight: 700 }}>{reais(r.saldo)}</Text></Text>}
        </View>

        <View style={e.lado}>
          <Numero nome={`Em ${nomeDoMes(r.esteMes.mes).toLowerCase().split(" ")[0]}`} valor={reais(r.esteMes.total)} sub={r.meses.length > 1 ? `mês passado: ${reais(r.mesPassado)}` : "o primeiro mês"} />
          <Numero nome="Bolinhas marcadas" valor={milhar(r.registros.length)} sub={`em ${plural(r.diasGuardando, "dia", "dias")}`} />
          <Numero nome="Melhor mês" valor={r.total ? mesCurto(r.melhorMes.mes) : "Ainda não"} sub={reais(r.melhorMes.total)} />
          <Numero nome="Maior valor num dia" valor={reais(r.maiorDia?.valor ?? 0)} sub={r.maiorDia ? `em ${diaCurto(r.maiorDia.dia)}` : "ainda não"} />
        </View>

        {o && (
          <View style={[e.cartao, { flexDirection: "row", gap: 14, alignItems: "center" }]} wrap={false}>
            {/* eslint-disable-next-line jsx-a11y/alt-text */}
            {foto && <Image src={foto} style={{ width: 120, height: 82, borderRadius: 8, objectFit: "cover" }} />}
            <View style={{ flex: 1 }}>
              <Text style={[e.h2, { marginBottom: 4 }]}>{limpo(o.nome) || "Objetivo de vocês"}</Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 5 }}>
                <Text><Text style={[e.forte, { color: ACENTO }]}>{reais(o.guardado)}</Text> de {reais(o.valor)}</Text>
                <Text style={e.forte}>{Math.floor(Math.min(1, o.guardado / o.valor) * 100)}%</Text>
              </View>
              <Barra partes={[{ parte: o.guardado / o.valor, cor: ACENTO }]} />
              <Text style={[e.nota, { marginTop: 6 }]}>{o.falta ? `Faltam ${reais(o.falta)}. ` : ""}{limpo(o.frase)}</Text>
            </View>
          </View>
        )}

        <Bloco largo titulo={r.meses.length > 12 ? "Mês a mês, nos últimos 12" : "Mês a mês"}>
          {r.total ? <><Colunas altura={o ? 66 : 120} itens={doze.map((m) => ({ nome: mesCurto(m.mes), valores: m.valores }))} /><Legenda nomes={curtos} /></> : <Text style={e.nota}>Aparece com a primeira bolinha.</Text>}
        </Bloco>
        {r.total > 0 && <Bloco largo titulo="O pote crescendo"><Crescendo meses={r.meses} /></Bloco>}
        <Rodape />
      </Page>

      <Page size="A4" style={[e.pagina, { gap: 12 }]}>
        <View style={e.cartao} wrap={false}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={e.h2}>As quatro disputas</Text>
            <Text>{lider ? <><Text style={[e.forte, { color: CORES[lider - 1] }]}>{curtos[lider - 1]}</Text> na frente, {Math.max(...pontos)} a {Math.min(...pontos)}</> : "Tudo empatado"}</Text>
          </View>
          {disputas.map((d) => {
            const [nome, mostrar] = DISPUTAS[d.chave];
            const maior = Math.max(1, ...d.valores);
            return (
              <View key={d.chave} style={[e.linha, { gap: 10 }]}>
                <Text style={{ width: 128 }}>{nome}</Text>
                {d.valores.map((v, k) => (
                  <View key={k} style={{ flex: 1 }}>
                    <Text style={[{ fontSize: 9, marginBottom: 3 }, d.vencedor === k + 1 ? { fontWeight: 700, color: CORES[k] } : { color: APAGADO }]}>{curtos[k]}: {mostrar(v)}{d.quantias ? ` (${reais(d.quantias[k])})` : ""}</Text>
                    <Barra altura={5} partes={[{ parte: v / maior, cor: CORES[k] }]} />
                  </View>
                ))}
              </View>
            );
          })}
        </View>

        {r.total > 0 && (
          <View style={e.lado} wrap={false}>
            <Bloco titulo="Dia da semana em que mais entra"><Colunas altura={76} itens={r.semana.map((d) => ({ nome: d.dia, valores: d.valores }))} /><Legenda nomes={curtos} /></Bloco>
            <Bloco titulo="Bolinhas de cada valor">
              {r.valores.map((v) => (
                <View key={v.valor} style={{ flexDirection: "row", alignItems: "center", marginBottom: 5 }}>
                  <Text style={{ width: 42, fontSize: 9 }}>{reais(v.valor)}</Text>
                  <View style={{ flex: 1, gap: 2 }}>
                    {v.quantas.map((q, k) => (
                      <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                        <View style={{ width: `${(q / maiorQuantia) * 84}%`, height: 6, borderRadius: 3, backgroundColor: CORES[k] }} /><Text style={{ fontSize: 7, color: APAGADO, lineHeight: 1 }}>{q}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
              <Legenda nomes={curtos} />
            </Bloco>
          </View>
        )}

        {r.cartelas.length > 0 && (
          <View style={e.cartao} wrap={r.cartelas.length > 10}>
            <Text style={e.h2}>Cartelas</Text>
            {r.cartelas.map((c) => (
              <View key={`${c.usuarioId}-${c.numero}`} style={[e.linha, { gap: 10 }]} wrap={false}>
                <Text style={{ width: 150 }}><Text style={[e.forte, { color: CORES[c.usuarioId - 1] }]}>{curtos[c.usuarioId - 1]}</Text>, {c.numero}ª cartela</Text>
                <View style={{ flex: 1 }}><Barra altura={7} partes={[{ parte: c.guardado / c.meta, cor: CORES[c.usuarioId - 1] }]} /></View>
                <Text style={{ width: 150, textAlign: "right" }}>{reais(c.guardado)} de {reais(c.meta)}</Text>
              </View>
            ))}
          </View>
        )}

        {passados.length > 0 && (
          <View style={e.cartao} wrap={passados.length > 14}>
            <Text style={e.h2}>Como terminou cada mês</Text>
            {passados.map((m) => {
              const l = m.dupla ? null : m.placar.lider;
              return (
                <View key={m.mes} style={[e.linha, { gap: 10 }]} wrap={false}>
                  <Text style={{ width: 110 }}>{nomeDoMes(m.mes)}</Text>
                  <Text style={{ width: 130 }}><Text style={[e.forte, l ? { color: CORES[l - 1] } : {}]}>{m.dupla ? "Em dupla" : l ? curtos[l - 1] : "Empate"}</Text>, {m.dupla ? (m.dupla.bateu ? "bateram a meta" : "não deu") : `${Math.max(...m.placar.pontos)} a ${Math.min(...m.placar.pontos)}`}</Text>
                  <Text style={[e.nota, { flex: 1 }]}>{m.dupla ? `Meta dos dois: ${reais(m.dupla.meta)}` : m.premio ? limpo(l ? `${curtos[2 - l]} ${m.premio}` : `Quem perder ${m.premio}`) : ""}</Text>
                  <Text style={{ width: 60, textAlign: "right" }}>{reais(m.total)}</Text>
                </View>
              );
            })}
          </View>
        )}

        {r.retiradas.length + r.rendimentos.length + r.conferencias.length > 0 && (
          <View style={e.cartao} wrap={r.retiradas.length + r.rendimentos.length > 10}>
            <Text style={e.h2}>Retiradas, rendimentos e conferências</Text>
            {[...r.retiradas].reverse().map((x) => (
              <View key={x.id} style={[e.linha, { gap: 10 }]} wrap={false}>
                <Text style={{ width: 62, color: APAGADO }}>{diaCurto(x.dia)}</Text>
                <Text style={[e.forte, { width: 90, color: CORES[x.usuarioId - 1] }]}>{curtos[x.usuarioId - 1]}</Text>
                <Text style={{ flex: 1 }}>{limpo(x.motivo) || "Sem descrição"}{x.doObjetivo ? ", do objetivo" : ""}</Text>
                <Text style={{ width: 60, textAlign: "right" }}>{reais(x.valor)}</Text>
              </View>
            ))}
            {[...r.rendimentos].reverse().map((x) => (
              <View key={`r${x.id}`} style={[e.linha, { gap: 10 }]} wrap={false}>
                <Text style={{ width: 62, color: APAGADO }}>{diaCurto(x.dia)}</Text>
                <Text style={[e.forte, { width: 90, color: CORES[x.usuarioId - 1] }]}>{curtos[x.usuarioId - 1]}</Text>
                <Text style={{ flex: 1 }}>Rendimento da conta</Text>
                <Text style={{ width: 60, textAlign: "right" }}>+ {reais(x.valor)}</Text>
              </View>
            ))}
            {r.conferencias.slice(-1).map((c) => (
              <Text key="conferencia" style={[e.nota, { marginTop: 8 }]}>Última conferência com o dinheiro de verdade, em {diaCurto(c.dia)}: {curtos[c.usuarioId - 1]} contou {reais(c.valor)}, e deveria haver {reais(c.esperado)}. {c.resultado}.</Text>
            ))}
          </View>
        )}

        <Bloco largo titulo="Troféus">
          <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
            {r.trofeus.map((c) => {
              const donos = c.donos.map((id) => id - 1);
              return (
                <View key={c.chave} style={[e.linha, { width: "48.5%", gap: 6 }]}>
                  <Svg viewBox="0 0 16 16" style={{ width: 14, height: 14 }}>
                    {donos.length ? <><Circle cx={8} cy={8} r={8} fill={ACENTO} /><Path d="M4.5 8.2 7 10.6 11.6 5.6" stroke="#fff" strokeWidth={1.7} fill="none" /></> : <Circle cx={8} cy={8} r={7.3} stroke="#b9b0a2" strokeWidth={1} fill="none" />}
                  </Svg>
                  <View style={{ flex: 1 }}><Text style={[e.forte, { fontSize: 9.5 }]}>{c.nome}</Text><Text style={[e.nota, { fontSize: 8 }]}>{limpo(c.como)}</Text></View>
                  <View style={{ alignItems: "flex-end", maxWidth: 90 }}>
                    {donos.length ? donos.map((k) => <Text key={k} style={[e.forte, { fontSize: 8.5, color: CORES[k] }]}>{curtos[k]}</Text>) : <Text style={[e.nota, { fontSize: 8 }]}>Ninguém ainda</Text>}
                  </View>
                </View>
              );
            })}
          </View>
        </Bloco>
        <Rodape />
      </Page>

      {folhas.map((f, i) => (
        <Page key={i} size="A4" style={e.pagina}>
          <Text style={[e.h2, { fontSize: 18 }]}>{i ? "Registros, continuação" : "Registros, do mais novo ao mais antigo"}</Text>
          <View style={{ flexDirection: "row", gap: 22 }}>
            {[0, 1].map((k) => (
              <View key={k} style={{ flex: 1 }}>
                {f[k]?.map((x, n) => (
                  <View key={n} style={{ flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: LINHA, height: 15, alignItems: "center", fontSize: 8.5 }}>
                    <Text style={{ width: 84, color: APAGADO }}>{diaCurto(x.dia)} {x.hora}</Text>
                    <Text style={{ flex: 1, fontWeight: 700, color: CORES[x.usuarioId - 1], maxLines: 1, textOverflow: "ellipsis" }}>{curtos[x.usuarioId - 1]}</Text>
                    <Text style={{ width: 42, textAlign: "right" }}>{reais(x.valor)}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
          <Rodape />
        </Page>
      ))}
    </Document>
  );
}
