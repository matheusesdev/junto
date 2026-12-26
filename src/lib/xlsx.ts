import { strToU8, zipSync } from "fflate";

/* Escreve um .xlsx (um zip de XML) com estilos, fórmulas e gráficos nativos, só com o que o Cofrinho usa. */

export type Estilo = {
  tam?: number; negrito?: boolean; cor?: string; fundo?: string; formato?: string;
  h?: "left" | "center" | "right"; v?: "top" | "center" | "bottom"; quebra?: boolean; recuo?: number; linha?: string; // linha: cor da borda de baixo
};
type Celula = { v?: string | number; f?: string; e?: Estilo };
type Serie = { nome: string; cats: string; vals: string; cor: string; cores?: string[] };
export type Grafico = {
  tipo: "coluna" | "barra" | "area" | "rosca"; empilhado?: boolean; descricao: string; series: Serie[];
  de: string; ate: string; // da célula `de` até o canto de cima à esquerda de `ate`
  formato?: string; legenda?: boolean; semEixos?: boolean; semValores?: boolean; maximo?: number; rotulos?: boolean;
};
const FONTE = "Arial";
const TEXTO = "6F685E";
const GRADE = "DDD6CB";

const esc = (s: string) =>
  // Caracteres de controle não existem em XML 1.0 e fariam o Excel recusar o arquivo.
  s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const letra = (n: number): string => (n > 26 ? letra(Math.floor((n - 1) / 26)) : "") + String.fromCharCode(65 + ((n - 1) % 26));
const lugar = (ref: string) => {
  const [, l, r] = /^\$?([A-Z]+)\$?(\d+)$/.exec(ref)!;
  return { c: [...l].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0), r: Number(r) };
};
/** Dia como número de série do Excel; a hora é a fração do dia. */
export const serial = (dia: string, hora = "00:00") => Date.parse(`${dia}T${hora}:00Z`) / 86_400_000 + 25569;

export class Folha {
  linhas = new Map<number, Map<number, Celula>>();
  mesclas: string[] = [];
  larguras: number[] = [];
  alturas = new Map<number, number>();
  graficos: Grafico[] = [];
  barras: { faixa: string; cor: string }[] = [];
  filtro?: string;
  congelar = 0; // quantas linhas do topo ficam paradas
  deitada = false;
  umaPagina = false;
  constructor(readonly nome: string, readonly cor: string) {}

  por(ref: string, v: string | number | { f: string; v: string | number }, e?: Estilo) {
    const [de, ate] = ref.split(":");
    const a = lugar(de);
    const b = ate ? lugar(ate) : a;
    for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) this.celula(r, c).e = e;
    Object.assign(this.celula(a.r, a.c), typeof v === "object" ? v : { v });
    if (ate) this.mesclas.push(ref);
    return this;
  }
  pintar(faixa: string, e: Estilo) {
    const [a, b] = faixa.split(":").map(lugar);
    for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) this.celula(r, c).e = e;
    return this;
  }
  private celula(r: number, c: number) {
    if (!this.linhas.has(r)) this.linhas.set(r, new Map());
    const l = this.linhas.get(r)!;
    if (!l.has(c)) l.set(c, {});
    return l.get(c)!;
  }
}

class Estilos {
  fontes = [`<font><sz val="11"/><name val="${FONTE}"/><family val="2"/></font>`];
  fundos = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  bordas = ["<border><left/><right/><top/><bottom/><diagonal/></border>"];
  formatos: string[] = [];
  usos = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  private indice = (lista: string[], x: string) => (lista.includes(x) ? lista.indexOf(x) : lista.push(x) - 1);
  private vistos = new Map<string, number>();
  de(e?: Estilo): number {
    if (!e) return 0;
    const chave = JSON.stringify(e);
    const ja = this.vistos.get(chave);
    if (ja !== undefined) return ja;
    const fonte = this.indice(this.fontes, `<font>${e.negrito ? "<b/>" : ""}<sz val="${e.tam ?? 11}"/><color rgb="FF${e.cor ?? "1F1C18"}"/><name val="${FONTE}"/><family val="2"/></font>`);
    const fundo = e.fundo ? this.indice(this.fundos, `<fill><patternFill patternType="solid"><fgColor rgb="FF${e.fundo}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const borda = e.linha ? this.indice(this.bordas, `<border><left/><right/><top/><bottom style="thin"><color rgb="FF${e.linha}"/></bottom><diagonal/></border>`) : 0;
    const formato = e.formato ? 164 + this.indice(this.formatos, e.formato) : 0;
    const n = this.usos.push(
      `<xf numFmtId="${formato}" fontId="${fonte}" fillId="${fundo}" borderId="${borda}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment${e.h || e.recuo ? ` horizontal="${e.h ?? "left"}"` : ""} vertical="${e.v ?? "center"}"${e.quebra ? ' wrapText="1"' : ""}${e.recuo ? ` indent="${e.recuo}"` : ""}/></xf>`,
    ) - 1;
    this.vistos.set(chave, n);
    return n;
  }
  xml() {
    const lista = (nome: string, itens: string[]) => (itens.length ? `<${nome} count="${itens.length}">${itens.join("")}</${nome}>` : "");
    return `${CABECA}<styleSheet xmlns="${MAIN}">${lista("numFmts", this.formatos.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${esc(f)}"/>`))}${lista("fonts", this.fontes)}${lista("fills", this.fundos)}${lista("borders", this.bordas)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${lista("cellXfs", this.usos)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  }
}

const CABECA = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const DML = "http://schemas.openxmlformats.org/drawingml/2006";
const PACOTE = "http://schemas.openxmlformats.org/package/2006";
const relacoes = (itens: [string, string][]) =>
  `${CABECA}<Relationships xmlns="${PACOTE}/relationships">${itens.map(([tipo, alvo], i) => `<Relationship Id="rId${i + 1}" Type="${tipo.startsWith("http") ? tipo : `${REL}/${tipo}`}" Target="${alvo}"/>`).join("")}</Relationships>`;

function folhaXml(f: Folha, estilos: Estilos, primeira: boolean) {
  const linhas = [...f.linhas].sort((a, b) => a[0] - b[0]).map(([r, celulas]) => {
    const alta = f.alturas.get(r);
    const cs = [...celulas].sort((a, b) => a[0] - b[0]).map(([c, x]) => {
      const inicio = `<c r="${letra(c)}${r}" s="${estilos.de(x.e)}"`;
      const formula = x.f ? `<f>${esc(x.f)}</f>` : "";
      if (x.v === undefined) return `${inicio}/>`;
      if (typeof x.v === "number") return `${inicio}>${formula}<v>${x.v}</v></c>`;
      return x.f ? `${inicio} t="str">${formula}<v>${esc(x.v)}</v></c>` : `${inicio} t="inlineStr"><is><t>${esc(x.v)}</t></is></c>`;
    });
    return `<row r="${r}"${alta ? ` ht="${alta}" customHeight="1"` : ""}>${cs.join("")}</row>`;
  });
  const id = (i: number) => `{${String(i + 1).padStart(8, "0")}-C0F1-4A00-9000-0000000000AA}`;
  const barras = f.barras.map((b, i) =>
    `<conditionalFormatting sqref="${b.faixa}"><cfRule type="dataBar" priority="${i + 1}"><dataBar><cfvo type="num" val="0"/><cfvo type="num" val="1"/><color rgb="FF${b.cor}"/></dataBar><extLst><ext xmlns:x14="http://schemas.microsoft.com/office/spreadsheetml/2009/9/main" uri="{B025F937-C7B1-47D3-B67F-A62EFF666E3E}"><x14:id>${id(i)}</x14:id></ext></extLst></cfRule></conditionalFormatting>`).join("");
  // Sem a extensão, o Excel pinta a barra em degradê.
  const barrasLisas = f.barras.length
    ? `<extLst><ext xmlns:x14="http://schemas.microsoft.com/office/spreadsheetml/2009/9/main" uri="{78C0D931-6437-407d-A8EE-F0AAD7539E65}"><x14:conditionalFormattings>${f.barras.map((b, i) =>
        `<x14:conditionalFormatting xmlns:xm="http://schemas.microsoft.com/office/excel/2006/main"><x14:cfRule type="dataBar" id="${id(i)}"><x14:dataBar minLength="0" maxLength="100" gradient="0"><x14:cfvo type="num"><xm:f>0</xm:f></x14:cfvo><x14:cfvo type="num"><xm:f>1</xm:f></x14:cfvo><x14:negativeFillColor rgb="FF${b.cor}"/><x14:axisColor rgb="FF${b.cor}"/></x14:dataBar></x14:cfRule><xm:sqref>${b.faixa}</xm:sqref></x14:conditionalFormatting>`).join("")}</x14:conditionalFormattings></ext></extLst>`
    : "";
  const painel = f.congelar ? `<pane ySplit="${f.congelar}" topLeftCell="A${f.congelar + 1}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${f.congelar + 1}" sqref="A${f.congelar + 1}"/>` : '<selection activeCell="A1" sqref="A1"/>';
  return `${CABECA}<worksheet xmlns="${MAIN}" xmlns:r="${REL}"><sheetPr><tabColor rgb="FF${f.cor}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0"${primeira ? ' tabSelected="1"' : ""} workbookViewId="0">${painel}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="18" customHeight="1"/><cols>${f.larguras.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join("")}</cols><sheetData>${linhas.join("")}</sheetData>${f.filtro ? `<autoFilter ref="${f.filtro}"/>` : ""}${f.mesclas.length ? `<mergeCells count="${f.mesclas.length}">${f.mesclas.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>` : ""}${barras}<printOptions horizontalCentered="1"/><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${f.deitada ? "landscape" : "portrait"}" fitToWidth="1" fitToHeight="${f.umaPagina ? 1 : 0}"/><headerFooter><oddFooter>&amp;L&amp;8Cofrinho a dois&amp;R&amp;8Página &amp;P de &amp;N</oddFooter></headerFooter>${f.graficos.length ? '<drawing r:id="rId1"/>' : ""}${barrasLisas}</worksheet>`;
}

const texto = (tam: number, cor: string, negrito = false) =>
  `<c:txPr><a:bodyPr/><a:lstStyle/><a:p><a:pPr><a:defRPr sz="${tam * 100}" b="${negrito ? 1 : 0}"><a:solidFill><a:srgbClr val="${cor}"/></a:solidFill><a:latin typeface="${FONTE}"/></a:defRPr></a:pPr><a:endParaRPr lang="pt-BR"/></a:p></c:txPr>`;
const cheio = (cor: string) => `<a:solidFill><a:srgbClr val="${cor}"/></a:solidFill>`;

function graficoXml(g: Grafico, folhas: Folha[]) {
  // Os valores das células vão junto no gráfico: prévias de celular mostram isso sem recalcular nada.
  const ler = (ref: string) => {
    const [, nome, faixa] = /^'(.+)'!(.+)$/.exec(ref)!;
    const f = folhas.find((x) => x.nome === nome)!;
    const [a, b = a] = faixa.split(":").map(lugar);
    const itens: Celula[] = [];
    for (let r = a.r; r <= b.r; r++) for (let c = a.c; c <= b.c; c++) itens.push(f.linhas.get(r)?.get(c) ?? {});
    return itens;
  };
  const dados = (ref: string) => {
    const itens = ler(ref);
    const numeros = itens.every((x) => typeof x.v === "number");
    const pontos = `<c:ptCount val="${itens.length}"/>${itens.map((x, i) => `<c:pt idx="${i}"><c:v>${esc(String(x.v ?? ""))}</c:v></c:pt>`).join("")}`;
    return numeros
      ? `<c:numRef><c:f>${esc(ref)}</c:f><c:numCache><c:formatCode>${esc(itens[0]?.e?.formato ?? "General")}</c:formatCode>${pontos}</c:numCache></c:numRef>`
      : `<c:strRef><c:f>${esc(ref)}</c:f><c:strCache>${pontos}</c:strCache></c:strRef>`;
  };
  const rosca = g.tipo === "rosca";
  const rotulos = g.rotulos
    ? `<c:dLbls>${rosca ? '<c:numFmt formatCode="0%" sourceLinked="0"/>' : `<c:numFmt formatCode="${esc(g.formato ?? "General")}" sourceLinked="0"/>`}<c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>${texto(9, rosca ? "FFFFFF" : TEXTO, rosca)}${rosca ? "" : '<c:dLblPos val="outEnd"/>'}<c:showLegendKey val="0"/><c:showVal val="${rosca ? 0 : 1}"/><c:showCatName val="0"/><c:showSerName val="0"/><c:showPercent val="${rosca ? 1 : 0}"/><c:showBubbleSize val="0"/></c:dLbls>`
    : "";
  const series = g.series.map((s, i) =>
    `<c:ser><c:idx val="${i}"/><c:order val="${i}"/><c:tx>${dados(s.nome)}</c:tx><c:spPr>${cheio(s.cor)}${g.tipo === "area" ? `<a:ln w="28575">${cheio(s.cor)}</a:ln>` : rosca ? `<a:ln w="25400">${cheio("FFFFFF")}</a:ln>` : ""}</c:spPr>${g.tipo === "coluna" || g.tipo === "barra" ? '<c:invertIfNegative val="0"/>' : ""}${(s.cores ?? []).map((cor, k) => `<c:dPt><c:idx val="${k}"/><c:bubble3D val="0"/><c:spPr>${cheio(cor)}<a:ln w="25400">${cheio("FFFFFF")}</a:ln></c:spPr></c:dPt>`).join("")}${rotulos}<c:cat>${dados(s.cats)}</c:cat><c:val>${dados(s.vals)}</c:val></c:ser>`).join("");
  const eixos = '<c:axId val="111"/><c:axId val="222"/>';
  const forma = rosca
    ? `<c:doughnutChart><c:varyColors val="1"/>${series}<c:firstSliceAng val="0"/><c:holeSize val="62"/></c:doughnutChart>`
    : g.tipo === "area"
      ? `<c:areaChart><c:grouping val="standard"/><c:varyColors val="0"/>${series}${eixos}</c:areaChart>`
      : `<c:barChart><c:barDir val="${g.tipo === "barra" ? "bar" : "col"}"/><c:grouping val="${g.empilhado ? "stacked" : "clustered"}"/><c:varyColors val="0"/>${series}<c:gapWidth val="${g.semEixos ? 0 : 55}"/><c:overlap val="${g.empilhado ? 100 : -5}"/>${eixos}</c:barChart>`;
  const deitado = g.tipo === "barra";
  const some = g.semEixos ? 1 : 0;
  const eixosXml = rosca ? "" :
    `<c:catAx><c:axId val="111"/><c:scaling><c:orientation val="${deitado ? "maxMin" : "minMax"}"/></c:scaling><c:delete val="${some}"/><c:axPos val="${deitado ? "l" : "b"}"/><c:numFmt formatCode="${esc(ler(g.series[0].cats)[0]?.e?.formato ?? "General")}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="low"/><c:spPr><a:ln w="9525">${cheio(GRADE)}</a:ln></c:spPr>${texto(9, TEXTO)}<c:crossAx val="222"/><c:crosses val="autoZero"/><c:auto val="0"/><c:lblAlgn val="ctr"/><c:lblOffset val="100"/><c:noMultiLvlLbl val="1"/></c:catAx>` +
    `<c:valAx><c:axId val="222"/><c:scaling><c:orientation val="minMax"/>${g.maximo ? `<c:max val="${g.maximo}"/>` : ""}<c:min val="0"/></c:scaling><c:delete val="${some || g.semValores ? 1 : 0}"/><c:axPos val="${deitado ? "t" : "l"}"/>${some || g.semValores ? "" : `<c:majorGridlines><c:spPr><a:ln w="6350">${cheio(GRADE)}</a:ln></c:spPr></c:majorGridlines>`}<c:numFmt formatCode="${esc(g.formato ?? "General")}" sourceLinked="0"/><c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/><c:spPr><a:ln><a:noFill/></a:ln></c:spPr>${texto(9, TEXTO)}<c:crossAx val="111"/><c:crosses val="autoZero"/><c:crossBetween val="${g.tipo === "area" ? "midCat" : "between"}"/></c:valAx>`;
  const inteiro = g.semEixos ? '<c:layout><c:manualLayout><c:layoutTarget val="inner"/><c:xMode val="edge"/><c:yMode val="edge"/><c:x val="0"/><c:y val="0"/><c:w val="1"/><c:h val="1"/></c:manualLayout></c:layout>' : "<c:layout/>";
  return `${CABECA}<c:chartSpace xmlns:c="${DML}/chart" xmlns:a="${DML}/main" xmlns:r="${REL}"><c:roundedCorners val="0"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea>${inteiro}${forma}${eixosXml}<c:spPr><a:noFill/></c:spPr></c:plotArea>${g.legenda ? `<c:legend><c:legendPos val="b"/><c:overlay val="0"/>${texto(10, "1F1C18")}</c:legend>` : ""}<c:plotVisOnly val="1"/><c:dispBlanksAs val="zero"/></c:chart><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>`;
}

function desenhoXml(f: Folha) {
  const canto = (ref: string) => { const { c, r } = lugar(ref); return `<xdr:col>${c - 1}</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>${r - 1}</xdr:row><xdr:rowOff>0</xdr:rowOff>`; };
  return `${CABECA}<xdr:wsDr xmlns:xdr="${DML}/spreadsheetDrawing" xmlns:a="${DML}/main">${f.graficos.map((g, i) =>
    `<xdr:twoCellAnchor><xdr:from>${canto(g.de)}</xdr:from><xdr:to>${canto(g.ate)}</xdr:to><xdr:graphicFrame macro=""><xdr:nvGraphicFramePr><xdr:cNvPr id="${i + 2}" name="Gráfico ${i + 1}" descr="${esc(g.descricao)}"/><xdr:cNvGraphicFramePr/></xdr:nvGraphicFramePr><xdr:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/></xdr:xfrm><a:graphic><a:graphicData uri="${DML}/chart"><c:chart xmlns:c="${DML}/chart" xmlns:r="${REL}" r:id="rId${i + 1}"/></a:graphicData></a:graphic></xdr:graphicFrame><xdr:clientData/></xdr:twoCellAnchor>`).join("")}</xdr:wsDr>`;
}

export function escreverXlsx(folhas: Folha[], titulo: string, agora: Date): Uint8Array {
  const estilos = new Estilos();
  const partes: Record<string, string> = {};
  const tipos: [string, string][] = [];
  const PLAN = "application/vnd.openxmlformats-officedocument.spreadsheetml";
  let n = 0;
  folhas.forEach((f, i) => {
    partes[`xl/worksheets/sheet${i + 1}.xml`] = folhaXml(f, estilos, i === 0);
    tipos.push([`xl/worksheets/sheet${i + 1}.xml`, `${PLAN}.worksheet+xml`]);
    if (!f.graficos.length) return;
    partes[`xl/worksheets/_rels/sheet${i + 1}.xml.rels`] = relacoes([["drawing", `../drawings/drawing${i + 1}.xml`]]);
    partes[`xl/drawings/drawing${i + 1}.xml`] = desenhoXml(f);
    tipos.push([`xl/drawings/drawing${i + 1}.xml`, "application/vnd.openxmlformats-officedocument.drawing+xml"]);
    partes[`xl/drawings/_rels/drawing${i + 1}.xml.rels`] = relacoes(f.graficos.map((g) => {
      partes[`xl/charts/chart${++n}.xml`] = graficoXml(g, folhas);
      tipos.push([`xl/charts/chart${n}.xml`, "application/vnd.openxmlformats-officedocument.drawingml.chart+xml"]);
      return ["chart", `../charts/chart${n}.xml`];
    }));
  });
  partes["xl/styles.xml"] = estilos.xml();
  tipos.push(["xl/styles.xml", `${PLAN}.styles+xml`], ["xl/workbook.xml", `${PLAN}.sheet.main+xml`], ["docProps/core.xml", `application/vnd.openxmlformats-package.core-properties+xml`]);
  const citar = (f: Folha) => `'${f.nome.replaceAll("'", "''")}'`;
  const fixo = (faixa: string) => faixa.replace(/([A-Z]+)(\d+)/g, "$$$1$$$2");
  const nomes = folhas.flatMap((f, i) => [
    ...(f.filtro ? [`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">${esc(citar(f))}!${fixo(f.filtro)}</definedName>`] : []),
    ...(f.congelar ? [`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">${esc(citar(f))}!$${f.congelar}:$${f.congelar}</definedName>`] : []),
  ]).join("");
  partes["xl/workbook.xml"] = `${CABECA}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${folhas.map((f, i) => `<sheet name="${esc(f.nome)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>${nomes ? `<definedNames>${nomes}</definedNames>` : ""}<calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`;
  partes["xl/_rels/workbook.xml.rels"] = relacoes([...folhas.map((_, i) => ["worksheet", `worksheets/sheet${i + 1}.xml`] as [string, string]), ["styles", "styles.xml"]]);
  partes["docProps/core.xml"] = `${CABECA}<cp:coreProperties xmlns:cp="${PACOTE}/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${esc(titulo)}</dc:title><dc:creator>Cofrinho a dois</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${agora.toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`;
  partes["_rels/.rels"] = relacoes([["officeDocument", "xl/workbook.xml"], [`${PACOTE}/relationships/metadata/core-properties`, "docProps/core.xml"]]);
  partes["[Content_Types].xml"] = `${CABECA}<Types xmlns="${PACOTE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${tipos.map(([p, t]) => `<Override PartName="/${p}" ContentType="${t}"/>`).join("")}</Types>`;
  // O [Content_Types].xml vem primeiro no zip, como o próprio Excel faz.
  const ordem = Object.keys(partes).sort((a, b) => Number(b.startsWith("[")) - Number(a.startsWith("[")));
  return zipSync(Object.fromEntries(ordem.map((p) => [p, strToU8(partes[p])])), { level: 6 });
}
