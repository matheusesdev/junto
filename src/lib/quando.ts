const FUSO = "America/Sao_Paulo";
/** "agora", "há 12 min", "há 3 h", "ontem", "12 dez". */
export function haQuanto(em: Date, agora = new Date()): string {
  const min = Math.floor((agora.getTime() - em.getTime()) / 60_000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const dia = (d: Date) => Date.parse(new Intl.DateTimeFormat("en-CA", { timeZone: FUSO }).format(d)) / 86_400_000;
  const dias = dia(agora) - dia(em);
  if (dias === 0) return `há ${Math.floor(min / 60)} h`;
  return dias === 1 ? "ontem" : diaMes(em);
}
export const diaMes = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "numeric", month: "short" }).format(d).replace(/ de |\./g, (x) => (x === "." ? "" : " "));
export const diaEHora = (d: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(d).replace(/ de /, " ").replace(".", "");
/** 0,4 → "24 min"; 6,2 → "6 h"; 60 → "3 dias". */
export function duracao(horas: number): { n: string; un: string } {
  if (horas < 1) return { n: String(Math.max(1, Math.round(horas * 60))), un: "min" };
  if (horas < 48) return { n: String(Math.round(horas)), un: "h" };
  return { n: String(Math.round(horas / 24)), un: "dias" };
}
export const iniciais = (nome: string | null) => (nome ? nome.split(" ").filter(Boolean).map((p) => p[0]).filter((_, i, l) => i === 0 || i === l.length - 1).join("").toUpperCase() : "?");
