"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { avisarPar, enviar, esquecerAparelho, guardarAparelho, lerInscricao } from "@/lib/avisos";
import { criarCartela, definirMarca } from "@/lib/cartelas";
import { autenticar, criarConta } from "@/lib/contas";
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
  revalidatePath("/", "layout");
  return ok;
}

export async function ligarAvisos(dados: unknown, testar: boolean): Promise<boolean> {
  await exigirUsuario();
  const inscricao = lerInscricao(dados);
  if (!inscricao) return false;
  await guardarAparelho((await tokenAtual())!, inscricao);
  return testar !== true || enviar([inscricao], { titulo: "Avisos ligados", corpo: "É assim que o Cofrinho vai avisar você." });
}

export async function desligarAvisos(endpoint: string): Promise<void> {
  const eu = await exigirUsuario();
  await esquecerAparelho(eu.id, String(endpoint));
}
