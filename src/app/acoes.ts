"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { avisarPar, enviar, esquecerAparelho, guardarAparelho, lerInscricao } from "@/lib/avisos";
import { criarCartela, definirMarca, definirMarcas } from "@/lib/cartelas";
import { autenticar, criarConta, criarRecuperacao, trocarSenha, type Resultado } from "@/lib/contas";
import { esconderPassos } from "@/lib/passos";
import { apostar, avisarAposta, avisarProvocacao, definirLembrete, definirObjetivo, devolverTrofeus, erguerTrofeus, provocar, verMes, verProvocacao } from "@/lib/jogo";
import { avisarMarco, guardarMarco, tirarMarco, verMarco } from "@/lib/caminho";
import { abrirBilhete, avisarBilhete, escreverBilhete, rasgarBilhete } from "@/lib/bilhetes";
import { avisarRendimento, avisarRetirada, conferir, desfazerRendimento, desfazerRetirada, render, retirar, verDesafio } from "@/lib/dinheiro";
import { avisarDupla, combinar, descombinar } from "@/lib/dupla";
import { lerLembrete } from "@/lib/regras";
import { encerrarSessao, exigirUsuario, iniciarSessao, tokenAtual } from "@/lib/sessao";

export type EstadoFormulario = { erro: string; campos: Record<string, string> } | null;

const texto = (dados: FormData, campo: string) => {
  const v = dados.get(campo);
  return typeof v === "string" ? v : "";
};

export async function entrar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const login = texto(dados, "login");
  const r = await autenticar(login, texto(dados, "senha"));
  if (!r.ok) return { erro: r.erro, campos: { login } };
  await iniciarSessao(r.valor.id);
  redirect("/");
}

export async function cadastrar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const campos = { nome: texto(dados, "nome"), login: texto(dados, "login"), codigo: texto(dados, "codigo") };
  const r = await criarConta({ ...campos, senha: texto(dados, "senha") });
  if (!r.ok) return { erro: r.erro, campos };
  await iniciarSessao(r.valor.id);
  redirect("/");
}

export async function sair(): Promise<void> {
  await encerrarSessao();
  redirect("/entrar");
}

export async function novaCartela(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const eu = await exigirUsuario();
  const meta = texto(dados, "meta");
  // Aceita "3000" e "3.000"; qualquer outra coisa vira NaN e cai na validação.
  const limpa = meta.trim().replace(/\.(?=\d{3}(\D|$))/g, "");
  const r = await criarCartela(eu.id, /^\d+$/.test(limpa) ? Number(limpa) : NaN);
  if (!r.ok) return { erro: r.erro, campos: { meta } };
  revalidatePath("/", "layout");
  return null;
}

export async function marcar(bolinhaId: string, marcada: boolean): Promise<boolean> {
  const eu = await exigirUsuario();
  const ok = await definirMarca(eu.id, String(bolinhaId), marcada === true);
  // Depois da resposta, para o toque não esperar pelo aviso.
  if (ok && marcada === true) after(() => avisarPar(eu).catch((e) => console.error("Aviso ao par falhou", e)));
  if (ok && marcada !== true) await devolverTrofeus(eu.casal);
  revalidatePath("/", "layout");
  return ok;
}

/** Dinheiro extra: todas de uma vez, ou nenhuma. */
export async function marcarVarias(ids: string[], marcada: boolean): Promise<boolean> {
  const eu = await exigirUsuario();
  const ok = Array.isArray(ids) && (await definirMarcas(eu.id, ids.map(String), marcada === true));
  if (ok && marcada === true) after(() => avisarPar(eu).catch((e) => console.error("Aviso ao par falhou", e)));
  if (ok && marcada !== true) await devolverTrofeus(eu.casal);
  revalidatePath("/", "layout");
  return ok;
}

export async function ligarAvisos(dados: unknown, testar: boolean): Promise<boolean> {
  await exigirUsuario();
  const inscricao = lerInscricao(dados);
  if (!inscricao) return false;
  await guardarAparelho((await tokenAtual())!, inscricao);
  if (testar === true) revalidatePath("/", "layout");
  return testar !== true || enviar([inscricao], { titulo: "Avisos ligados", corpo: "É assim que o Juntô vai avisar você." });
}

export async function desligarAvisos(endpoint: string): Promise<void> {
  const eu = await exigirUsuario();
  await esquecerAparelho(eu.id, String(endpoint));
}

export async function recuperar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const campos = { login: texto(dados, "login"), codigo: texto(dados, "codigo") };
  const r = await trocarSenha({ ...campos, senha: texto(dados, "senha") });
  if (!r.ok) return { erro: r.erro, campos };
  await iniciarSessao(r.valor.id);
  redirect("/nos-dois"); // é onde se cria o próximo código
}

export async function criarCodigo(senha: string): Promise<Resultado<string>> {
  const eu = await exigirUsuario();
  return criarRecuperacao(eu.id, String(senha));
}

/** As ações daqui para baixo devolvem a mensagem de erro, ou null se deu certo. */
export async function salvarObjetivo(dados: FormData): Promise<string | null> {
  const eu = await exigirUsuario();
  const foto = dados.get("foto");
  const r = await definirObjetivo(eu.casal, {
    nome: texto(dados, "nome"),
    valor: Number(texto(dados, "valor") || NaN),
    novo: texto(dados, "novo") === "sim",
    prazo: texto(dados, "prazo") || null,
    foto: foto instanceof File ? Buffer.from(await foto.arrayBuffer()) : foto === "tirar" ? null : undefined,
  });
  if (!r.ok) return r.erro;
  revalidatePath("/", "layout");
  return null;
}

export async function fecharPassos(): Promise<string | null> {
  await esconderPassos((await exigirUsuario()).id);
  revalidatePath("/");
  return null;
}

export async function salvarAposta(premio: string): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await apostar(eu, String(premio));
  if (!r.ok) return r.erro;
  if (r.valor.mudou) after(() => avisarAposta(eu, r.valor.premio).catch((e) => console.error("Aviso da aposta falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function mandarProvocacao(frase: string): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await provocar(eu, String(frase));
  if (!r.ok) return r.erro;
  after(() => avisarProvocacao(eu).catch((e) => console.error("Aviso da provocação falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function surpresaVista(tipo: "provocacao" | "mes" | "desafio" | "marco" | "bilhete", qual: string): Promise<void> {
  const eu = await exigirUsuario();
  await (tipo === "bilhete" ? abrirBilhete(eu, String(qual)) : tipo === "marco" ? verMarco(eu.id, Number(qual)) : tipo === "desafio" ? verDesafio(eu.id, Number(qual)) : tipo === "mes" ? verMes(eu.id, String(qual)) : verProvocacao(eu, String(qual)));
  revalidatePath("/", "layout");
}

export async function salvarLembrete(dados: { tipo: string; dia: number; hora: number } | null): Promise<string | null> {
  const eu = await exigirUsuario();
  const lembrete = dados && lerLembrete(dados);
  if (dados && !lembrete) return "Escolha um dia e um horário da lista.";
  await definirLembrete(eu.id, lembrete);
  revalidatePath("/nos-dois");
  return null;
}

export async function trofeusVistos(chaves: string[]): Promise<void> {
  const eu = await exigirUsuario();
  if (!Array.isArray(chaves)) return;
  await erguerTrofeus(eu.id, chaves.map(String));
  revalidatePath("/", "layout");
}

export async function anotarRetirada(d: { valor: number; motivo: string; doObjetivo: boolean }): Promise<string | null> {
  const eu = await exigirUsuario();
  const valor = Number(d?.valor);
  const r = await retirar(eu, { valor, motivo: String(d?.motivo ?? ""), doObjetivo: d?.doObjetivo === true });
  if (!r.ok) return r.erro;
  after(() => avisarRetirada(eu, valor, r.valor.motivo).catch((e) => console.error("Aviso da retirada falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function apagarRetirada(id: string): Promise<string | null> {
  const eu = await exigirUsuario();
  await desfazerRetirada(eu.casal, String(id));
  revalidatePath("/", "layout");
  return null;
}

export async function conferirDinheiro(valor: number): Promise<Resultado<{ valor: number; esperado: number }>> {
  const eu = await exigirUsuario();
  const r = await conferir(eu, Number(valor));
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

export async function salvarMarco(dados: FormData): Promise<string | null> {
  const eu = await exigirUsuario();
  const foto = dados.get("foto");
  const parte = Number(texto(dados, "parte") || NaN);
  const r = await guardarMarco(eu, {
    base: Number(texto(dados, "base") || NaN),
    parte,
    frase: texto(dados, "frase"),
    foto: foto instanceof File ? Buffer.from(await foto.arrayBuffer()) : undefined,
  });
  if (!r.ok) return r.erro;
  if (r.valor.novo) after(() => avisarMarco(eu, parte).catch((e) => console.error("Aviso da foto falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function apagarMarco(id: string): Promise<string | null> {
  const eu = await exigirUsuario();
  await tirarMarco(eu.casal, String(id));
  revalidatePath("/", "layout");
  return null;
}

export async function anotarRendimento(valor: number): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await render(eu, Number(valor));
  if (!r.ok) return r.erro;
  after(() => avisarRendimento(eu, Number(valor)).catch((e) => console.error("Aviso do rendimento falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function apagarRendimento(id: string): Promise<string | null> {
  const eu = await exigirUsuario();
  await desfazerRendimento(eu.casal, String(id));
  await devolverTrofeus(eu.casal);
  revalidatePath("/", "layout");
  return null;
}

export async function salvarBilhete(d: { base: number; parte: number; texto: string }): Promise<string | null> {
  const eu = await exigirUsuario();
  const parte = Number(d?.parte);
  const r = await escreverBilhete(eu, { base: Number(d?.base), parte, texto: String(d?.texto ?? "") });
  if (!r.ok) return r.erro;
  if (r.valor.novo) after(() => avisarBilhete(eu, parte).catch((e) => console.error("Aviso do bilhete falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function apagarBilhete(id: string): Promise<string | null> {
  const eu = await exigirUsuario();
  await rasgarBilhete(eu, String(id));
  revalidatePath("/", "layout");
  return null;
}

export async function combinarDupla(d: { mes: string; meta: number }): Promise<string | null> {
  const eu = await exigirUsuario();
  const mes = String(d?.mes), meta = Number(d?.meta);
  const r = await combinar(eu, { mes, meta });
  if (!r.ok) return r.erro;
  await devolverTrofeus(eu.casal);
  if (r.valor.mudou) after(() => avisarDupla(eu, mes, meta).catch((e) => console.error("Aviso do mês em dupla falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function descombinarDupla(mes: string): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await descombinar(eu.casal, String(mes));
  if (!r.ok) return r.erro;
  await devolverTrofeus(eu.casal);
  revalidatePath("/", "layout");
  return null;
}
