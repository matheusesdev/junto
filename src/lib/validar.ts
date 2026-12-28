/** Regras do cadastro. Valem na tela, para avisar cedo, e de novo no servidor, que é quem decide. */
export type Problema = { campo: string; erro: string };

export const limparNome = (v: string) => v.normalize("NFC").trim().replace(/\s+/g, " ");
export const limparEmail = (v: string) => v.normalize("NFC").trim().toLowerCase();
export const emailValido = (e: string) => e.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(e);
// Só letras, espaço, apóstrofo e hífen: um nome aparece em avisos e no convite, e não pode carregar um endereço de site.
const nomeValido = (n: string, ate: number) => n.length <= ate && /^\p{L}[\p{L}\p{M}'’ -]*$/u.test(n);

const COMUNS = ["senha", "password", "qwerty", "asdf", "zxcv", "abc123", "brasil", "flamengo", "corinthians", "palmeiras", "saopaulo", "vasco", "gremio", "santos", "cruzeiro", "teamo", "amor", "jesus", "deus", "familia", "felicidade", "admin", "mudar", "iloveyou", "junto", "casal", "dinheiro"];
const semAcento = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export type Forca = { nota: 0 | 1 | 2 | 3 | 4; nome: string; dica: string | null };
const NOMES = ["", "Fraca", "Razoável", "Boa", "Forte"];

/** Quanto a senha resiste a chute. O que é previsível (sequência, repetição, palavra comum, o próprio nome) quase não conta. */
export function forcaDaSenha(senha: string, pessoais: string[] = []): Forca {
  if (!senha) return { nota: 0, nome: "", dica: null };
  if (senha.length < 8) return { nota: 1, nome: NOMES[1], dica: "Use pelo menos 8 caracteres." };
  const simples = semAcento(senha);
  let resto = simples, dica: string | null = null;
  const tirar = (parte: string, motivo: string) => {
    if (parte.length < 3 || !resto.includes(parte)) return;
    resto = resto.split(parte).join("*");
    dica ??= motivo;
  };
  for (const p of pessoais.flatMap((x) => semAcento(x).split(/[^a-z0-9]+/))) tirar(p, "Evite usar o seu nome ou e-mail na senha.");
  for (const c of COMUNS) tirar(c, "Evite palavras muito usadas em senhas.");
  const antes = resto.length;
  resto = resto.replace(/(.)\1{2,}/g, "$1").replace(/(19|20)\d\d/g, "*");
  // Sequências: 1234, abcd, 4321.
  resto = [...resto].filter((c, i, l) => {
    const passo = (a: number) => l[a] && l[a - 1] ? l[a].charCodeAt(0) - l[a - 1].charCodeAt(0) : 0;
    return !(i > 1 && Math.abs(passo(i)) === 1 && passo(i) === passo(i - 1));
  }).join("");
  if (resto.length < antes) dica ??= "Evite sequências, repetições e anos.";
  const tipos = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(senha)).length;
  const bits = new Set(resto).size < 4 ? 0 : resto.length * [0, 3, 3.7, 4.2, 4.6][tipos];
  const nota = bits < 26 ? 1 : bits < 38 ? 2 : bits < 52 ? 3 : 4;
  return { nota, nome: NOMES[nota], dica: nota >= 3 ? null : dica ?? "Deixe mais longa. Três ou quatro palavras soltas funcionam bem." };
}

export function problemaNaSenha(senha: string, confirma: string, pessoais: string[] = []): Problema | null {
  if (senha.length < 8) return { campo: "senha", erro: "A senha precisa ter pelo menos 8 caracteres." };
  if (senha.length > 200) return { campo: "senha", erro: "A senha pode ter até 200 caracteres." };
  const { nota, dica } = forcaDaSenha(senha, pessoais);
  if (nota < 2) return { campo: "senha", erro: `Essa senha é fácil de adivinhar. ${dica}` };
  if (senha !== confirma) return { campo: "confirmaSenha", erro: "As duas senhas estão diferentes." };
  return null;
}

export function problemaNoEmail(email: string, confirma: string): Problema | null {
  if (!emailValido(limparEmail(email))) return { campo: "email", erro: "Confira o e-mail. Ele precisa ser como nome@exemplo.com." };
  if (limparEmail(email) !== limparEmail(confirma)) return { campo: "confirmaEmail", erro: "Os dois e-mails estão diferentes." };
  return null;
}

export function problemaNoNome(d: { nome: string; sobrenome: string }): Problema | null {
  if (!nomeValido(limparNome(d.nome), 30)) return { campo: "nome", erro: "Digite seu nome, só com letras e até 30 delas." };
  if (!nomeValido(limparNome(d.sobrenome), 60)) return { campo: "sobrenome", erro: "Digite seu sobrenome, só com letras e até 60 delas." };
  return null;
}
/** As duas caixas do cadastro. Nunca vêm marcadas. */
export function problemaNoAceite(d: { maior?: string; aceite?: string }): Problema | null {
  if (d.maior !== "sim") return { campo: "maior", erro: "O Juntô é só para maiores de 18 anos." };
  if (d.aceite !== "sim") return { campo: "aceite", erro: "Para usar o Juntô, é preciso aceitar os Termos de uso." };
  return null;
}

/** O e-mail do par é opcional. Vazio, nada a conferir. */
export function problemaNoPar(emailPar: string | undefined, meu: string): Problema | null {
  const par = limparEmail(emailPar ?? "");
  if (!par) return null;
  if (!emailValido(par)) return { campo: "emailPar", erro: "Confira o e-mail do seu par, ou deixe em branco." };
  if (par === limparEmail(meu)) return { campo: "emailPar", erro: "Esse é o seu e-mail. Coloque o do seu par, ou deixe em branco." };
  return null;
}

/** Quem chega pelo convite do e-mail: o endereço já veio certo. */
export type DadosDoConvidado = { maior?: string; aceite?: string; nome: string; sobrenome: string; senha: string; confirmaSenha: string };
export function problemaNoConvidado(d: DadosDoConvidado, email = ""): Problema | null {
  return problemaNoNome(d) ?? problemaNaSenha(d.senha, d.confirmaSenha, [d.nome, d.sobrenome, email.split("@")[0]]) ?? problemaNoAceite(d);
}

export type DadosDoCadastro = DadosDoConvidado & { email: string; confirmaEmail: string; emailPar?: string };
export function problemaNoCadastro(d: DadosDoCadastro): Problema | null {
  return problemaNoNome(d) ?? problemaNoEmail(d.email, d.confirmaEmail) ?? problemaNaSenha(d.senha, d.confirmaSenha, [d.nome, d.sobrenome, d.email.split("@")[0]]) ?? problemaNoPar(d.emailPar, d.email) ?? problemaNoAceite(d);
}

/** O que a pessoa pode contar em /problema. */
export const TIPOS_DE_RELATO = { defeito: "Não funciona", estranho: "Está estranho", ideia: "Tive uma ideia" };
export type TipoDeRelato = keyof typeof TIPOS_DE_RELATO;
/** Tudo o que chega ao painel do dono. */
export const TIPOS_DE_MENSAGEM = { ...TIPOS_DE_RELATO, avaliacao: "Avaliação" };
export type TipoDeMensagem = keyof typeof TIPOS_DE_MENSAGEM;
/** O que dá para marcar ao avaliar o Juntô. */
export const ASSUNTOS = { disputa: "A disputa com o par", cartela: "As bolinhas e a cartela", meta: "A meta do casal", recados: "Provocações e bilhetes", trofeus: "Troféus e desafios", avisos: "Avisos e lembretes", visual: "O visual", facilidade: "A facilidade de usar" };
export type Assunto = keyof typeof ASSUNTOS;
export const RELATO_MAXIMO = 2000;
/** O Gmail para em 25 MB por mensagem, e um anexo cresce um terço no caminho: 15 de vídeo mais os prints cabem. */
export const PRINTS_MAXIMO = 4, VIDEO_MAXIMO = 15 * 1024 * 1024;
export const VIDEOS: Record<string, string> = { "video/mp4": "mp4", "video/quicktime": "mov", "video/webm": "webm" };
