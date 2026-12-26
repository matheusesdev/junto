import { milhar, nomeDoMes } from "./regras";
import { diaCurto, type Relatorio } from "./relatorio";
import { escreverXlsx, Folha, serial, type Estilo } from "./xlsx";

const TINTA = "1F1C18", APAGADO = "6F685E", ACENTO = "A5662A", SUAVE = "EFDFCB", PAPEL = "F5F2EC", LINHA = "DDD6CB", BRANCO = "FFFFFF";
const REAIS = '"R$ "#,##0';
const MES = "[$-416]mmm/yy";
const CORES = [ACENTO, TINTA];

const titulo: Estilo = { tam: 20, negrito: true, v: "bottom" };
const nota: Estilo = { tam: 10, cor: APAGADO };
const secao: Estilo = { tam: 13, negrito: true };
const cabeca: Estilo = { tam: 10, negrito: true, cor: BRANCO, fundo: TINTA, h: "left", recuo: 1 };
const linha: Estilo = { linha: LINHA, h: "left", recuo: 1 };
const numero: Estilo = { linha: LINHA, h: "right", recuo: 1 };

/** O Excel compara nomes sem ligar para maiúsculas: dois iguais somariam as duas pessoas juntas. */
const separarNomes = ([a, b]: [string, string]): [string, string] => (a.toLowerCase() === b.toLowerCase() ? [a, `${b} 2`] : [a, b]);

export function montarPlanilha(r: Relatorio, agora = new Date()): Uint8Array {
  const nomes = separarNomes([r.pessoas[0].nome, r.pessoas[1].nome]);
  const painel = new Folha("Painel", ACENTO);
  const meses = new Folha("Por mês", TINTA);
  const detalhes = new Folha("Detalhes", APAGADO);
  const registros = new Folha("Registros", LINHA);
  const retiradas = new Folha("Retiradas", APAGADO);

  /* ---------- Registros: a única folha digitada; as outras somam daqui ---------- */
  const fimReg = Math.max(5, 4 + r.registros.length);
  const col = (l: string) => `Registros!$${l}$5:$${l}$${fimReg}`;
  registros.larguras = [14, 10, 24, 14, 12, 18];
  registros.alturas.set(1, 32).set(4, 24);
  registros.congelar = 4;
  registros.filtro = `A4:F${fimReg}`;
  registros.por("A1:F1", "Registros", titulo).por("A2:F2", "Cada bolinha marcada, da primeira à última. As outras folhas somam a partir daqui.", nota);
  ["Data", "Hora", "Quem", "Valor", "Cartela", "Juntos até aqui"].forEach((t, i) => registros.por(`${"ABCDEF"[i]}4`, t, { ...cabeca, h: i > 2 ? "right" : "left" }));
  let soma = 0;
  r.registros.forEach((x, i) => {
    const l = 5 + i;
    soma += x.valor;
    registros
      .por(`A${l}`, serial(x.dia), { ...linha, formato: "dd/mm/yyyy", h: "left" })
      .por(`B${l}`, serial("1970-01-01", x.hora) - 25569, { ...linha, formato: "hh:mm", h: "left", cor: APAGADO })
      .por(`C${l}`, nomes[x.usuarioId - 1], { ...linha, negrito: true, cor: CORES[x.usuarioId - 1] })
      .por(`D${l}`, x.valor, { ...numero, formato: REAIS })
      .por(`E${l}`, x.numero, { ...numero, formato: "0" })
      .por(`F${l}`, { f: i ? `F${l - 1}+D${l}` : `D${l}`, v: soma }, { ...numero, formato: REAIS, cor: APAGADO });
  });

  /* ---------- Retiradas e conferências ---------- */
  const fimRet = Math.max(5, 4 + r.retiradas.length);
  const saidas = `SUM(Retiradas!$E$5:$E$${fimRet})`;
  const topoRend = fimRet + 4;
  const fimRend = topoRend + 1 + Math.max(1, r.rendimentos.length);
  const entradas = `SUM(Retiradas!$E$${topoRend + 2}:$E$${fimRend})`;
  retiradas.larguras = [14, 24, 44, 18, 16];
  retiradas.umaPagina = true;
  retiradas.alturas.set(1, 32).set(4, 24);
  retiradas.por("A1:E1", "Retiradas", titulo).por("A2:E2", "O que saiu e o que rendeu. As bolinhas continuam marcadas e o ranking não muda.", nota);
  const cabecalho = (y: number, nomesDasColunas: string[], direitaDe: number) =>
    nomesDasColunas.forEach((t, i) => retiradas.por(`${"ABCDE"[i]}${y}`, t, { ...cabeca, h: i >= direitaDe ? "right" : "left" }));
  cabecalho(4, ["Data", "Quem", "Para que foi", "Gasto em", "Valor"], 4);
  if (!r.retiradas.length) retiradas.por("A5:D5", "Nenhuma retirada até aqui.", nota);
  r.retiradas.forEach((x, i) => {
    const y = 5 + i;
    if (x.motivo.length > 40) retiradas.alturas.set(y, 32);
    retiradas
      .por(`A${y}`, serial(x.dia), { ...linha, formato: "dd/mm/yyyy" })
      .por(`B${y}`, nomes[x.usuarioId - 1], { ...linha, negrito: true, cor: CORES[x.usuarioId - 1] })
      .por(`C${y}`, x.motivo, { ...linha, quebra: true })
      .por(`D${y}`, x.doObjetivo ? "Objetivo" : "Outra coisa", { ...linha, cor: APAGADO })
      .por(`E${y}`, x.valor, { ...numero, formato: REAIS });
  });
  const resumo: Estilo = { negrito: true, fundo: SUAVE, formato: REAIS, h: "right", recuo: 1 };
  retiradas.pintar(`A${fimRet + 1}:E${fimRet + 2}`, resumo)
    .por(`A${fimRet + 1}:D${fimRet + 1}`, "Total retirado", { ...resumo, h: "left" }).por(`E${fimRet + 1}`, { f: saidas, v: r.retiradas.reduce((a, x) => a + x.valor, 0) }, resumo)
    .por(`A${fimRet + 2}:D${fimRet + 2}`, "No pote agora", { ...resumo, h: "left" }).por(`E${fimRet + 2}`, { f: `MAX(0,SUM(${col("D")})+${entradas}-E${fimRet + 1})`, v: r.saldo }, resumo);
  retiradas.alturas.set(topoRend, 24).set(topoRend + 1, 22);
  retiradas.por(`A${topoRend}:E${topoRend}`, "Quanto o dinheiro rendeu", secao);
  cabecalho(topoRend + 1, ["Data", "Quem anotou", "", "", "Valor"], 4);
  if (!r.rendimentos.length) retiradas.por(`A${topoRend + 2}:D${topoRend + 2}`, "Nenhum rendimento anotado até aqui.", nota);
  r.rendimentos.forEach((x, i) => {
    const y = topoRend + 2 + i;
    retiradas.pintar(`A${y}:E${y}`, linha)
      .por(`A${y}`, serial(x.dia), { ...linha, formato: "dd/mm/yyyy" })
      .por(`B${y}`, nomes[x.usuarioId - 1], { ...linha, negrito: true, cor: CORES[x.usuarioId - 1] })
      .por(`E${y}`, x.valor, { ...numero, formato: REAIS });
  });
  const topoConf = fimRend + 2;
  retiradas.alturas.set(topoConf, 24).set(topoConf + 1, 22);
  retiradas.por(`A${topoConf}:E${topoConf}`, "Conferências com o dinheiro de verdade", secao);
  cabecalho(topoConf + 1, ["Data", "Quem contou", "Resultado", "Deveria haver", "Havia"], 3);
  if (!r.conferencias.length) retiradas.por(`A${topoConf + 2}:D${topoConf + 2}`, "Nenhuma conferência até aqui.", nota);
  r.conferencias.forEach((x, i) => {
    const y = topoConf + 2 + i;
    retiradas
      .por(`A${y}`, serial(x.dia), { ...linha, formato: "dd/mm/yyyy" })
      .por(`B${y}`, nomes[x.usuarioId - 1], { ...linha, negrito: true, cor: CORES[x.usuarioId - 1] })
      .por(`C${y}`, x.resultado, linha)
      .por(`D${y}`, x.esperado, { ...numero, formato: REAIS })
      .por(`E${y}`, x.valor, { ...numero, formato: REAIS });
  });

  /* ---------- Por mês ---------- */
  const fimMes = 4 + r.meses.length;
  meses.larguras = [13, 16, 16, 14, 16, 11, 18, 10, 44];
  meses.alturas.set(1, 32).set(4, 24);
  meses.congelar = 4;
  meses.deitada = true;
  meses.por("A1:I1", "Por mês", titulo).por("A2:I2", "O placar conta as quatro disputas do ranking. O mês atual ainda está valendo.", nota);
  ["Mês", ...nomes, "Juntos", "Acumulado", "Bolinhas", "Quem ganhou", "Placar", "Aposta ou meta"].forEach((t, i) => meses.por(`${"ABCDEFGHI"[i]}4`, t, { ...cabeca, h: i > 0 && i < 6 ? "right" : i === 7 ? "center" : "left", recuo: i === 7 ? undefined : 1 }));
  r.meses.forEach((m, i) => {
    const l = 5 + i;
    const doMes = `${col("A")},">="&$A${l},${col("A")},"<"&EDATE($A${l},1)`;
    const { lider, pontos } = m.placar;
    const d: Estilo = { ...numero, formato: REAIS };
    meses.alturas.set(l, 20);
    meses.por(`A${l}`, serial(`${m.mes}-01`), { ...linha, formato: MES, h: "left", negrito: true });
    m.valores.forEach((v, k) => meses.por(`${"BC"[k]}${l}`, { f: `SUMIFS(${col("D")},${doMes},${col("C")},${"BC"[k]}$4)`, v }, d));
    meses
      .por(`D${l}`, { f: `B${l}+C${l}`, v: m.total }, { ...d, negrito: true })
      .por(`E${l}`, { f: i ? `E${l - 1}+D${l}` : `D${l}`, v: m.acumulado }, { ...d, cor: APAGADO })
      .por(`F${l}`, { f: `COUNTIFS(${doMes})`, v: m.bolinhas }, { ...numero, formato: "0" })
      .por(`G${l}`, !m.total ? "Ninguém guardou" : m.dupla ? (m.dupla.bateu ? "Em dupla: bateram" : m.encerrado ? "Em dupla: não deu" : "Em dupla") : !m.encerrado ? "Em andamento" : lider ? nomes[lider - 1] : "Empate", { ...linha, recuo: 1, negrito: !m.dupla && m.encerrado && !!lider, cor: !m.dupla && m.encerrado && lider ? CORES[lider - 1] : APAGADO })
      .por(`H${l}`, m.total && !m.dupla ? `${Math.max(...pontos)} a ${Math.min(...pontos)}` : "", { linha: LINHA, h: "center" })
      .por(`I${l}`, m.dupla ? `Meta dos dois: R$ ${milhar(m.dupla.meta)}` : m.premio ? `Quem perder ${m.premio}` : "", { ...linha, recuo: 1, cor: APAGADO, quebra: true });
    if (m.premio && m.premio.length > 28) meses.alturas.set(l, 32);
  });
  const t = fimMes + 1;
  const total: Estilo = { negrito: true, fundo: SUAVE, formato: REAIS, h: "right", recuo: 1 };
  meses.alturas.set(t, 24);
  meses.pintar(`A${t}:I${t}`, total).por(`A${t}`, "Total", { ...total, h: "left" });
  [r.pessoas[0].total, r.pessoas[1].total, r.total].forEach((v, k) => meses.por(`${"BCD"[k]}${t}`, { f: `SUM(${"BCD"[k]}5:${"BCD"[k]}${fimMes})`, v }, total));
  meses.por(`F${t}`, { f: `SUM(F5:F${fimMes})`, v: r.registros.length }, { ...total, formato: "0" });

  /* ---------- Detalhes ---------- */
  detalhes.larguras = [24, 42, 16, 16, 16, 16];
  detalhes.umaPagina = true;
  detalhes.alturas.set(1, 32);
  detalhes.por("A1:F1", "Detalhes", titulo).por("A2:F2", "Cartelas, troféus e os números por trás dos gráficos do painel.", nota);
  let l = 4;
  const tabela = (nome: string, colunas: string[], direitaDe: number) => {
    detalhes.alturas.set(l, 24).set(l + 1, 22);
    detalhes.por(`A${l}`, nome, secao);
    colunas.forEach((c, i) => detalhes.por(`${"ABCDEF"[i]}${l + 1}`, c, { ...cabeca, h: i >= direitaDe ? "right" : "left" }));
    return (l += 2);
  };
  tabela("Cartelas", ["Quem", "Cartela", "Meta", "Guardado", "Falta", "Completo"], 2);
  const inicioCartelas = l;
  if (!r.cartelas.length) detalhes.por(`A${l++}`, "Nenhuma cartela ainda.", nota);
  for (const c of r.cartelas) {
    const d: Estilo = { ...numero, formato: REAIS };
    detalhes
      .por(`A${l}`, nomes[c.usuarioId - 1], { ...linha, negrito: true, cor: CORES[c.usuarioId - 1] })
      .por(`B${l}`, c.numero, { ...linha, formato: '0"ª cartela"', h: "left" })
      .por(`C${l}`, c.meta, d)
      .por(`D${l}`, { f: `SUMIFS(${col("D")},${col("C")},A${l},${col("E")},B${l})`, v: c.guardado }, d)
      .por(`E${l}`, { f: `C${l}-D${l}`, v: c.meta - c.guardado }, d)
      .por(`F${l}`, { f: `D${l}/C${l}`, v: c.guardado / c.meta }, { ...numero, formato: "0%" });
    l++;
  }
  const fimCartelas = l - 1;
  if (r.cartelas.length) detalhes.barras.push({ faixa: `F${inicioCartelas}:F${l - 1}`, cor: "D9A066" });
  l++;
  tabela("Troféus", ["Troféu", "Como ganhar", ...nomes], 2);
  r.trofeus.forEach((c) => {
    detalhes.por(`A${l}`, c.nome, { ...linha, negrito: true }).por(`B${l}`, c.como, { ...linha, cor: APAGADO });
    [1, 2].forEach((id, k) => {
      const tem = c.donos.includes(id);
      detalhes.por(`${"CD"[k]}${l}`, tem ? "Ganhou" : "Ainda não", { ...linha, h: "right", negrito: tem, cor: tem ? CORES[k] : "8A8378" });
    });
    l++;
  });
  l++;
  const semana = tabela("Quanto entra em cada dia da semana", ["Dia", "", ...nomes], 2);
  r.semana.forEach((d, i) => {
    detalhes.por(`A${l}`, d.dia, linha).por(`B${l}`, "", linha);
    d.valores.forEach((v, k) => detalhes.por(`${"CD"[k]}${l}`, { f: `SUMPRODUCT((${col("C")}=${"CD"[k]}$${semana - 1})*(WEEKDAY(${col("A")},2)=${i + 1}),${col("D")})`, v }, { ...numero, formato: REAIS }));
    l++;
  });
  l++;
  const valores = tabela("Bolinhas marcadas de cada valor", ["Valor", "", ...nomes], 2);
  r.valores.forEach((b) => {
    detalhes.por(`A${l}`, b.valor, { ...linha, formato: REAIS, h: "left" }).por(`B${l}`, "", linha);
    b.quantas.forEach((v, k) => detalhes.por(`${"CD"[k]}${l}`, { f: `COUNTIFS(${col("D")},$A${l},${col("C")},${"CD"[k]}$${valores - 1})`, v }, { ...numero, formato: "0" }));
    l++;
  });

  /* ---------- Painel ---------- */
  const p = painel;
  p.umaPagina = true;
  p.larguras = [2, 13, 13, 2, 13, 13, 2, 13, 13, 2, 13, 13, 2];
  const faixa: Estilo = { fundo: TINTA };
  p.pintar("A1:M4", faixa);
  p.alturas.set(1, 10).set(2, 34).set(3, 20).set(4, 10);
  p.por("B2:I2", "Cofrinho a dois", { ...faixa, tam: 24, negrito: true, cor: BRANCO });
  p.por("B3:I3", `${nomes[0]} e ${nomes[1]}`, { ...faixa, tam: 12, cor: "F2C48D" });
  p.por("J2:L2", "Atualizado em", { ...faixa, tam: 10, cor: "C9C1B4", h: "right", v: "bottom" });
  p.por("J3:L3", `${diaCurto(r.hoje)}, ${r.hora}`, { ...faixa, tam: 11, cor: BRANCO, h: "right" });

  type Numero = string | number | { f: string; v: string | number };
  const cartao = (c: string, topo: number, nome: string, valor: Numero, formato: string, sub: Numero, subFormato: string, cor = TINTA, escuro = false) => {
    const [a, b] = c.split(":");
    const fundo = escuro ? ACENTO : PAPEL;
    p.alturas.set(topo, 24).set(topo + 1, 32).set(topo + 2, 24);
    p.por(`${a}${topo}:${b}${topo}`, nome, { fundo, tam: 10, cor: escuro ? BRANCO : APAGADO, recuo: 1, v: "bottom" });
    p.por(`${a}${topo + 1}:${b}${topo + 1}`, valor, { fundo, tam: 20, negrito: true, cor: escuro ? BRANCO : cor, formato, h: "left", recuo: 1 });
    p.por(`${a}${topo + 2}:${b}${topo + 2}`, sub, { fundo, tam: 10, cor: escuro ? BRANCO : APAGADO, formato: subFormato, h: "left", recuo: 1, v: "top" });
  };
  const parte = (k: number) => (r.total ? r.pessoas[k].total / r.total : 0);
  const mes = (c: string) => `'Por mês'!${c}`;
  p.alturas.set(5, 12).set(9, 10).set(13, 14);
  const mexeu = r.retiradas.length + r.rendimentos.length > 0;
  cartao("B:C", 6, "Juntos, vocês guardaram", { f: `SUM(${col("D")})`, v: r.total }, REAIS,
    mexeu ? { f: `MAX(0,B7+${entradas}-${saidas})`, v: r.saldo } : r.diasGuardando, mexeu ? '"no pote agora: R$ "#,##0' : '[=1]"em 1 dia";"em "0" dias"', TINTA, true);
  (["E:F", "H:I"] as const).forEach((c, k) => {
    cartao(c, 6, nomes[k], { f: mes(`${"BC"[k]}${t}`), v: r.pessoas[k].total }, REAIS, { f: `IF($B$7=0,0,${c[0]}7/$B$7)`, v: parte(k) }, '0%" do total"', CORES[k]);
  });
  cartao("K:L", 6, `Em ${nomeDoMes(r.esteMes.mes).toLowerCase().split(" ")[0]}`, { f: mes(`D${fimMes}`), v: r.esteMes.total }, REAIS, r.meses.length > 1 ? { f: mes(`D${fimMes - 1}`), v: r.mesPassado } : "o primeiro mês", '"mês passado: R$ "#,##0');
  const media = r.registros.length ? r.total / r.registros.length : 0;
  cartao("B:C", 10, "Bolinhas marcadas", { f: `COUNT(${col("D")})`, v: r.registros.length }, "0", { f: `IF(B11=0,0,B7/B11)`, v: media }, '"média de R$ "#,##0');
  const dM = mes(`$D$5:$D$${fimMes}`);
  if (r.total) {
    cartao("E:F", 10, "Melhor mês", { f: `INDEX(${mes(`$A$5:$A$${fimMes}`)},MATCH(MAX(${dM}),${dM},0))`, v: serial(`${r.melhorMes.mes}-01`) }, MES, { f: `MAX(${dM})`, v: r.melhorMes.total }, REAIS);
    cartao("H:I", 10, "Maior valor num dia", r.maiorDia!.valor, REAIS, serial(r.maiorDia!.dia), '"em "dd/mm/yyyy');
  } else {
    cartao("E:F", 10, "Melhor mês", "Ainda não", "@", "marquem uma bolinha", "@");
    cartao("H:I", 10, "Maior valor num dia", 0, REAIS, "marquem uma bolinha", "@");
  }
  const { lider, pontos, disputas } = r.placar;
  cartao("K:L", 10, "Placar geral", `${Math.max(...pontos)} a ${Math.min(...pontos)}`, "@", lider ? `${nomes[lider - 1]} na frente` : "empatado", "@", lider ? CORES[lider - 1] : TINTA);

  const o = r.objetivo;
  p.alturas.set(14, 26).set(15, 20).set(16, 22).set(17, 22).set(18, 12);
  p.por("B14:L14", o ? `Objetivo: ${o.nome}` : "Objetivo", secao);
  if (o) {
    const guardado = `MAX(0,$B$7${r.rendimentos.length ? `+${entradas}` : ""}-${o.base}${r.retiradas.length ? `-SUMIFS(Retiradas!$E$5:$E$${fimRet},Retiradas!$D$5:$D$${fimRet},"Outra coisa")` : ""})`;
    const v: Estilo = { formato: REAIS, tam: 11 };
    p.por("B15", "Guardado", nota).por("C15", { f: guardado, v: o.guardado }, { ...v, negrito: true, cor: ACENTO, h: "left" });
    p.por("E15", "Falta", { ...nota, h: "right", recuo: 1 }).por("F15", { f: `MAX(0,H15-C15)`, v: o.falta }, { ...v, h: "left" });
    p.por("H15", o.valor, { formato: '"de R$ "#,##0', h: "left" });
    p.por("K15:L15", { f: "IF(H15=0,0,MIN(1,C15/H15))", v: Math.min(1, o.guardado / o.valor) }, { formato: "0%", h: "right", negrito: true, tam: 13 });
    p.por("B17:L17", o.frase, nota);
    p.graficos.push({
      tipo: "barra", empilhado: true, semEixos: true, maximo: o.valor, de: "B16", ate: "M17", descricao: `Objetivo ${o.nome}: ${Math.round(Math.min(1, o.guardado / o.valor) * 100)}% guardado`,
      series: [{ nome: "'Painel'!$B$15", cats: "'Painel'!$B$14", vals: "'Painel'!$C$15", cor: ACENTO }, { nome: "'Painel'!$E$15", cats: "'Painel'!$B$14", vals: "'Painel'!$F$15", cor: "E8E1D6" }],
    });
  } else p.por("B15:L15", "Escolham um objetivo em Nós dois, no Cofrinho, para acompanhar aqui.", nota);

  const doze = Math.max(5, fimMes - 11);
  const catMes = mes(`$A$${doze}:$A$${fimMes}`);
  const doDois = (aba: string, cab: number, cs: string, cats: string, de: number, ate: number) =>
    [0, 1].map((k) => ({ nome: `'${aba}'!$${cs[k]}$${cab}`, cats, vals: `'${aba}'!$${cs[k]}$${de}:$${cs[k]}$${ate}`, cor: CORES[k] }));
  const bloco = (topo: number, esq: string, dir: string) => { p.alturas.set(topo, 26); p.por(`B${topo}:F${topo}`, esq, secao).por(`H${topo}:L${topo}`, dir, secao); };
  bloco(19, r.meses.length > 12 ? "Mês a mês, nos últimos 12" : "Mês a mês", "Quem guardou quanto");
  p.graficos.push(
    { tipo: "coluna", empilhado: true, legenda: true, formato: REAIS, de: "B20", ate: "G33", descricao: "Quanto cada um guardou em cada mês", series: doDois("Por mês", 4, "BC", catMes, doze, fimMes) },
    { tipo: "rosca", legenda: true, rotulos: true, de: "H20", ate: "M33", descricao: "Parte de cada um no total", series: [{ nome: "'Painel'!$B$6", cats: "'Por mês'!$B$4:$C$4", vals: `'Por mês'!$B$${t}:$C$${t}`, cor: ACENTO, cores: CORES }] },
  );
  bloco(34, "O cofrinho crescendo", "Dia da semana em que mais entra");
  p.graficos.push(
    { tipo: "area", formato: REAIS, de: "B35", ate: "G48", descricao: "Total acumulado dos dois ao fim de cada mês", series: [{ nome: "'Por mês'!$E$4", cats: catMes, vals: mes(`$E$${doze}:$E$${fimMes}`), cor: "D9A066" }] },
    { tipo: "coluna", empilhado: true, legenda: true, formato: REAIS, de: "H35", ate: "M48", descricao: "Quanto cada um guardou em cada dia da semana", series: doDois("Detalhes", semana - 1, "CD", `'Detalhes'!$A$${semana}:$A$${semana + 6}`, semana, semana + 6) },
  );
  bloco(49, "As quatro disputas", "Bolinhas de cada valor");
  p.graficos.push({ tipo: "barra", legenda: true, rotulos: true, semValores: true, formato: "0", de: "H50", ate: "M58", descricao: "Quantas bolinhas de cada valor cada um marcou", series: doDois("Detalhes", valores - 1, "CD", `'Detalhes'!$A$${valores}:$A$${valores + 4}`, valores, valores + 4) });
  p.pintar("B50:F50", cabeca).por("B50:C50", "Desde o começo", cabeca);
  nomes.forEach((n, k) => p.por(`${"EF"[k]}50`, n, { ...cabeca, h: "right" }));
  const NOMES = { total: "Mais da própria meta", dias: "Mais dias guardando", semanas: "Mais semanas seguidas", maiorDia: "Maior parte num só dia" };
  disputas.forEach((d, i) => {
    const y = 51 + i;
    const formato = d.quantias ? "0.00%" : "0";
    const naMeta = (k: number) => `ROUND(SUMIFS(Detalhes!$F$${inicioCartelas}:$F$${fimCartelas},Detalhes!$A$${inicioCartelas}:$A$${fimCartelas},${"EF"[k]}$50),4)`;
    p.alturas.set(y, 26);
    p.pintar(`B${y}:F${y}`, linha).por(`B${y}:C${y}`, NOMES[d.chave], linha);
    d.valores.forEach((v, k) => p.por(`${"EF"[k]}${y}`, d.chave === "total" && r.cartelas.length ? { f: naMeta(k), v: v / 100 } : d.quantias ? v / 100 : v, { ...numero, formato, negrito: d.vencedor === k + 1, cor: d.vencedor === k + 1 ? CORES[k] : APAGADO }));
  });
  const pts: Estilo = { fundo: SUAVE, negrito: true, formato: "0", h: "right", recuo: 1 };
  p.alturas.set(50, 22).set(55, 26);
  p.pintar("B55:F55", pts).por("B55:C55", "Pontos", { ...pts, h: "left" });
  pontos.forEach((v, k) => p.por(`${"EF"[k]}55`, v, pts));

  if (!r.total) {
    p.graficos = [];
    for (const c of ["B20:F20", "H20:L20", "B35:F35", "H35:L35", "H50:L50"]) p.por(c, "Aparece com a primeira bolinha.", nota);
  }

  return escreverXlsx([painel, meses, detalhes, registros, retiradas], "Cofrinho a dois", agora);
}
