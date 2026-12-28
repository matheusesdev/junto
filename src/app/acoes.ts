"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { avisarChegada, avisarPar, avisarSaida, enviar, esquecerAparelho, guardarAparelho, lerInscricao } from "@/lib/avisos";
import { criarCartela, definirMarca, definirMarcas, todasAsMarcas } from "@/lib/cartelas";
import { aceitar, apagarConta, mudarCor, mudarNome, versaoAceita } from "@/lib/conta";
import type { Cor } from "@/lib/cores";
import { aceitarPeloEmail, avisarContaApagada, avisarEmailAntigo, avisarSenhaTrocada, confirmar, esquecerPedido, pedirConta, pedirSenha, pedirTrocaDeEmail, reenviar } from "@/lib/cadastro";
import { autenticar, criarRecuperacao, mudarSenha, dadosDaConta, trocarSenha, type Resultado } from "@/lib/contas";
import { cancelarConvite, convidarPorEmail, criarConvite, entrarNoCasal, pareceConvite } from "@/lib/convites";
import { marcarPasseio } from "@/lib/passeio";
import { esconderPassos } from "@/lib/passos";
import { apostar, avisarAposta, avisarProvocacao, definirLembrete, definirObjetivo, devolverTrofeus, erguerTrofeus, objetivoAtual, provocar, verMes, verProvocacao } from "@/lib/jogo";
import { avisarMarco, guardarMarco, tirarMarco, verMarco } from "@/lib/caminho";
import { abrirBilhete, avisarBilhete, escreverBilhete, rasgarBilhete } from "@/lib/bilhetes";
import { avisarRendimento, avisarRetirada, conferir, desfazerRendimento, desfazerRetirada, render, rendimentos, retiradas, retirar, verDesafio } from "@/lib/dinheiro";
import { movimentos } from "@/lib/pote";
import { avisarDivisao, proporDivisao, responderDivisao } from "@/lib/divisao";
import { apagarMetaPessoal, criarMetaPessoal, marcarPessoal, mudarMetaPessoal, proximaEtapa, terminarMetaPessoal } from "@/lib/pessoal";
import { avisarDupla, combinar, descombinar } from "@/lib/dupla";
import { cabeMais, DEMAIS } from "@/lib/limites";
import { problemaNoAceite, VIDEO_MAXIMO, VIDEOS } from "@/lib/validar";
import { cofre, guardarVideo, lugarParaVideo, pegarVideo, temCofre } from "@/lib/cofre";
import { deOnde, NAO_FOI, relatar } from "@/lib/relato";
import { adiarAvaliacao, avaliar } from "@/lib/avaliacao";
import { cartelaSugerida, faltaNaParte, minhaParte } from "@/lib/partes";
import { lerLembrete } from "@/lib/regras";
import { ritmoValido, type Ritmo } from "@/lib/ritmo";
import { avisarRitmo, definirRitmo } from "@/lib/ritmos";
import { usuarioAtual, encerrarSessao, exigirUsuario, guardarPedido, iniciarSessao, pedidoAtual, redeAtual, redeDentroDoLimite, tokenAtual } from "@/lib/sessao";

/** `campo` é onde está o problema, quando ele é de um campo só. */
export type EstadoFormulario = { erro: string; campo?: string; campos: Record<string, string> } | null;

const texto = (dados: FormData, campo: string) => {
  const v = dados.get(campo);
  return typeof v === "string" ? v : "";
};

export async function entrar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const login = texto(dados, "login");
  if (!(await redeDentroDoLimite("entrada"))) return { erro: DEMAIS, campos: { login } };
  const r = await autenticar(login, texto(dados, "senha"), await redeAtual());
  if (!r.ok) return { erro: r.erro, campos: { login } };
  await iniciarSessao(r.valor.id);
  const convite = texto(dados, "convite");
  redirect(pareceConvite(convite) ? `/convite/${convite}` : texto(dados, "ir") === "painel" ? "/painel" : "/");
}

/** Os campos que voltam preenchidos se der erro. As senhas nunca voltam. */
const campos = (dados: FormData, ...nomes: string[]) => Object.fromEntries(nomes.map((n) => [n, texto(dados, n)]));

export async function cadastrar(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const convite = texto(dados, "convite") || null;
  const voltam = campos(dados, "nome", "sobrenome", "email", "confirmaEmail", "emailPar", "maior", "aceite");
  // Campo que ninguém vê: só um robô preenche.
  if (texto(dados, "site")) return { erro: "Não conseguimos criar a conta. Tente de novo.", campos: voltam };
  if (!(await redeDentroDoLimite("cadastro"))) return { erro: DEMAIS, campos: voltam };
  if (!(await redeDentroDoLimite("cartas"))) return { erro: DEMAIS, campos: voltam };
  const r = await pedirConta({
    maior: texto(dados, "maior"), aceite: texto(dados, "aceite"),
    nome: texto(dados, "nome"), sobrenome: texto(dados, "sobrenome"), email: texto(dados, "email"), confirmaEmail: texto(dados, "confirmaEmail"),
    senha: texto(dados, "senha"), confirmaSenha: texto(dados, "confirmaSenha"), emailPar: texto(dados, "emailPar"), convite,
  });
  if (!r.ok) return { ...r, campos: voltam };
  await guardarPedido(r.valor);
  redirect("/confirmar");
}

export async function pedirSenhaNova(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  if (!(await redeDentroDoLimite("senha"))) return { erro: DEMAIS, campos: campos(dados, "email") };
  if (!(await redeDentroDoLimite("cartas"))) return { erro: DEMAIS, campos: campos(dados, "email") };
  const r = await pedirSenha(texto(dados, "email"), await redeAtual());
  if (!r.ok) return { ...r, campos: campos(dados, "email") };
  if ("entregar" in r && r.entregar) after(r.entregar);
  await guardarPedido(r.valor);
  redirect("/confirmar");
}

export async function confirmarCodigo(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const token = await pedidoAtual();
  if (!token) return { erro: "Esse pedido venceu. Comece de novo.", campos: {} };
  if (!(await redeDentroDoLimite("codigo"))) return { erro: DEMAIS, campos: {} };
  const r = await confirmar(token, texto(dados, "codigo"), { senha: texto(dados, "senha"), confirmaSenha: texto(dados, "confirmaSenha") });
  if (!r.ok) return { ...r, campos: {} };
  const { tipo, usuario, comPar, convidar, emailAntigo, senhaDe } = r.valor;
  await guardarPedido(null);
  if (emailAntigo) after(() => avisarEmailAntigo(emailAntigo));
  if (senhaDe) after(() => avisarSenhaTrocada(senhaDe));
  // O convite já fica pronto para a próxima tela; só o envio espera. Se ele falhar, "Mandar de novo" está em Nós dois.
  if (convidar) {
    const convite = await convidarPorEmail(usuario, convidar).catch((e) => { console.error("Convite do cadastro falhou", e); return null; });
    if (convite?.entregar) after(convite.entregar);
  }
  if (comPar) after(() => avisarChegada(usuario).catch((e) => console.error("Aviso da chegada falhou", e)));
  if (tipo === "email") redirect("/nos-dois#conta");
  await iniciarSessao(usuario.id);
  redirect("/");
}

/** A conta de quem abriu o convite pela mensagem. O e-mail não vem do formulário: é o do convite. */
export async function entrarConvidado(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const voltam = campos(dados, "nome", "sobrenome", "maior", "aceite");
  if (texto(dados, "site")) return { erro: "Não conseguimos criar a conta. Tente de novo.", campos: voltam };
  if (!(await redeDentroDoLimite("cadastro"))) return { erro: DEMAIS, campos: voltam };
  const r = await aceitarPeloEmail({
    convite: texto(dados, "convite"), prova: texto(dados, "prova"), nome: texto(dados, "nome"), sobrenome: texto(dados, "sobrenome"),
    senha: texto(dados, "senha"), confirmaSenha: texto(dados, "confirmaSenha"), maior: texto(dados, "maior"), aceite: texto(dados, "aceite"),
  });
  if (!r.ok) return { ...r, campos: voltam };
  const { valor: usuario } = r;
  after(() => avisarChegada(usuario).catch((e) => console.error("Aviso da chegada falhou", e)));
  await iniciarSessao(usuario.id);
  redirect("/");
}

export async function reenviarCodigo(): Promise<string | null> {
  const token = await pedidoAtual();
  if (!token) return "Esse pedido venceu. Comece de novo.";
  if (!(await redeDentroDoLimite("reenvio")) || !(await redeDentroDoLimite("cartas"))) return DEMAIS;
  const r = await reenviar(token, await redeAtual());
  if (!r.ok) return r.erro;
  if (r.entregar) after(r.entregar);
  await guardarPedido(token); // o prazo recomeça
  return null;
}

export async function desistirDoPedido(): Promise<void> {
  const token = await pedidoAtual();
  if (token) await esquecerPedido(token);
  await guardarPedido(null);
  redirect("/entrar");
}

export async function trocarEmail(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const eu = await exigirUsuario();
  if (!(await redeDentroDoLimite("cartas"))) return { erro: DEMAIS, campos: campos(dados, "email", "confirmaEmail") };
  const r = await pedirTrocaDeEmail(eu, { email: texto(dados, "email"), confirmaEmail: texto(dados, "confirmaEmail"), senha: texto(dados, "senhaAtual") });
  if (!r.ok) return { ...r, campos: campos(dados, "email", "confirmaEmail") };
  await guardarPedido(r.valor);
  redirect("/confirmar");
}

export async function trocarMinhaSenha(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const eu = await exigirUsuario();
  const r = await mudarSenha(eu.id, { senhaAtual: texto(dados, "senhaAtual"), senha: texto(dados, "senha"), confirmaSenha: texto(dados, "confirmaSenha") }, (await tokenAtual())!);
  if (!r.ok) return { ...r, campos: {} };
  const { email } = r.valor;
  if (email) after(() => avisarSenhaTrocada(email));
  return null;
}

export async function aceitarTermos(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const eu = await exigirUsuario();
  // Quem já aceitou uma versão antes confirmou a idade: na mudança de texto, o botão é o aceite.
  const problema = (await versaoAceita(eu.id)) ? null : problemaNoAceite(campos(dados, "maior", "aceite"));
  if (problema) return { ...problema, campos: campos(dados, "maior", "aceite") };
  await aceitar(eu.id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function trocarNome(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const eu = await exigirUsuario();
  const problema = await mudarNome(eu.id, { nome: texto(dados, "nome"), sobrenome: texto(dados, "sobrenome") });
  if (problema) return { ...problema, campos: campos(dados, "nome", "sobrenome") };
  revalidatePath("/", "layout");
  return null;
}

export async function escolherCor(cor: Cor | null): Promise<string | null> {
  const erro = await mudarCor((await exigirUsuario()).id, cor);
  revalidatePath("/", "layout");
  return erro;
}

export async function apagarMinhaConta(_: EstadoFormulario, dados: FormData): Promise<EstadoFormulario> {
  const eu = await exigirUsuario();
  if (!(await redeDentroDoLimite("apagar"))) return { erro: DEMAIS, campos: {} };
  const r = await apagarConta(eu, texto(dados, "senhaAtual"));
  if (!r.ok) return { erro: r.erro, campo: "senhaAtual", campos: {} };
  const { email, par } = r.valor;
  await encerrarSessao();
  if (email) after(() => avisarContaApagada(email));
  if (par) {
    await devolverTrofeus(eu.casal);
    after(() => avisarSaida(par, eu.nome).catch((e) => console.error("Aviso da saída falhou", e)));
  }
  redirect("/apagar-conta?feito=1");
}

export async function convidar(): Promise<string | null> {
  const r = await criarConvite(await exigirUsuario());
  revalidatePath("/nos-dois");
  return r.ok ? null : r.erro;
}

export async function convidarEmail(email: string): Promise<string | null> {
  const eu = await exigirUsuario();
  if (!(await redeDentroDoLimite("convite")) || !(await redeDentroDoLimite("cartas"))) return DEMAIS;
  const r = await convidarPorEmail(eu, String(email));
  if (!r.ok) return r.erro;
  const foi = await r.entregar!();
  revalidatePath("/", "layout");
  return foi ? null : "Não conseguimos enviar o e-mail agora. Tente de novo daqui a pouco, ou mande o link.";
}

export async function desconvidar(): Promise<string | null> {
  await cancelarConvite((await exigirUsuario()).casal);
  revalidatePath("/nos-dois");
  return null;
}

export async function aceitarConvite(token: string): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await entrarNoCasal(eu, String(token));
  if (!r.ok) return r.erro;
  await devolverTrofeus(r.valor);
  after(() => avisarChegada(eu).catch((e) => console.error("Aviso da chegada falhou", e)));
  revalidatePath("/", "layout");
  redirect("/nos-dois");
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
  let valor = /^\d+$/.test(limpa) ? Number(limpa) : NaN;
  // Com a meta do casal, a cartela é a parte da pessoa. O valor enviado só conta sem meta, ou com a parte já completa.
  const objetivo = await objetivoAtual(eu.casal);
  if (objetivo) {
    const [marcas, saidas, rendeu] = await Promise.all([todasAsMarcas(eu.casal), retiradas(eu.casal), rendimentos(eu.casal)]);
    valor = cartelaSugerida(faltaNaParte(objetivo, marcas, movimentos(saidas, rendeu), eu.lado)) ?? valor;
  }
  const r = await criarCartela(eu.id, valor);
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
  if (!(await redeDentroDoLimite("senha"))) return { erro: DEMAIS, campos: campos(dados, "login", "codigo") };
  const r = await trocarSenha({ login: texto(dados, "login"), codigo: texto(dados, "codigo"), senha: texto(dados, "senha"), confirmaSenha: texto(dados, "confirmaSenha") });
  if (!r.ok) return { ...r, campos: campos(dados, "login", "codigo") };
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
  const minha = texto(dados, "minha");
  const r = await definirObjetivo(eu.casal, {
    divisao: minha ? { lado: eu.lado, minha: Number(minha) } : undefined,
    nome: texto(dados, "nome"),
    valor: Number(texto(dados, "valor") || NaN),
    novo: texto(dados, "novo") === "sim",
    prazo: texto(dados, "prazo") || null,
    foto: foto instanceof File ? Buffer.from(await foto.arrayBuffer()) : foto === "tirar" ? null : undefined,
  });
  if (!r.ok) return r.erro;
  const ritmo = texto(dados, "ritmo");
  if (ritmoValido(ritmo)) await mudarRitmo(eu, ritmo);
  if (r.valor.propos) after(() => avisarDivisao(eu, Number(minha), false).catch((e) => console.error("Aviso da divisão falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

async function mudarRitmo(eu: { id: number; nome: string; casal: number }, ritmo: Ritmo) {
  if (await definirRitmo(eu.casal, ritmo)) after(() => avisarRitmo(eu, ritmo).catch((e) => console.error("Aviso do ritmo falhou", e)));
}
export async function salvarRitmo(ritmo: string): Promise<string | null> {
  const eu = await exigirUsuario();
  if (!ritmoValido(ritmo)) return "Escolha por semana ou por mês.";
  await mudarRitmo(eu, ritmo);
  revalidatePath("/", "layout");
  return null;
}

export async function mudarDivisao(minha: number): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await proporDivisao(eu, Number(minha));
  if (!r.ok) return r.erro;
  const { valeu, mudou } = r.valor;
  if (mudou) after(() => avisarDivisao(eu, Number(minha), valeu).catch((e) => console.error("Aviso da divisão falhou", e)));
  revalidatePath("/", "layout");
  return null;
}

export async function responderProposta(aceita: boolean, parte1: number): Promise<string | null> {
  const eu = await exigirUsuario();
  const r = await responderDivisao(eu, aceita === true, Number(parte1));
  if (r.ok && aceita === true) after(() => avisarDivisao(eu, minhaParte(Number(parte1), eu.lado), true).catch((e) => console.error("Aviso da divisão falhou", e)));
  revalidatePath("/", "layout");
  return r.ok ? null : r.erro;
}

/* Meta pessoal: só mexe na de quem está na sessão, e não avisa ninguém. */
const daPessoal = (r: Resultado<unknown>): string | null => {
  if (r.ok) revalidatePath("/minha-meta");
  return r.ok ? null : r.erro;
};
export async function criarMinhaMeta(d: { nome: string; valor: number }): Promise<string | null> {
  return daPessoal(await criarMetaPessoal((await exigirUsuario()).id, { nome: String(d?.nome ?? ""), valor: Number(d?.valor) }));
}
export async function mudarMinhaMeta(d: { nome: string; valor: number }): Promise<string | null> {
  return daPessoal(await mudarMetaPessoal((await exigirUsuario()).id, { nome: String(d?.nome ?? ""), valor: Number(d?.valor) }));
}
export async function abrirProximaEtapa(): Promise<string | null> {
  return daPessoal(await proximaEtapa((await exigirUsuario()).id));
}
export async function terminarMinhaMeta(): Promise<string | null> {
  return daPessoal(await terminarMetaPessoal((await exigirUsuario()).id));
}
export async function apagarMinhaMeta(id: string): Promise<string | null> {
  await apagarMetaPessoal((await exigirUsuario()).id, String(id));
  return daPessoal({ ok: true, valor: null });
}
export async function marcarMinhas(ids: string[], marcada: boolean): Promise<boolean> {
  const eu = await exigirUsuario();
  const ok = Array.isArray(ids) && (await marcarPessoal(eu.id, ids.map(String), marcada === true));
  revalidatePath("/minha-meta");
  return ok;
}

/** Terminou ou pulou o passeio guiado. */
export async function terminarPasseio(): Promise<void> {
  await marcarPasseio((await exigirUsuario()).id, true);
  revalidatePath("/", "layout");
}

export async function refazerPasseio(): Promise<void> {
  await marcarPasseio((await exigirUsuario()).id, false);
  revalidatePath("/", "layout");
  redirect("/");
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

/** Um endereço de uso único para o vídeo subir. Só para quem tem conta: o espaço é o mesmo das cópias de segurança. */
export async function prepararVideo(tipo: string, bytes: number): Promise<{ erro: string } | { caminho: string; chave: string }> {
  const eu = await exigirUsuario();
  if (!temCofre() || !Object.hasOwn(VIDEOS, tipo) || !(bytes > 0 && bytes <= VIDEO_MAXIMO)) return { erro: "Não consegui usar esse vídeo. Tente outro." };
  if (!(await cabeMais("video", `conta ${eu.id}`))) return { erro: "Você já mandou vários vídeos agora há pouco. Espere uma hora ou envie sem ele." };
  return lugarParaVideo(eu.id, tipo);
}

export async function avaliarJunto(a: { nota: number; escolhas: string[]; texto: string; medida: string }): Promise<string | null> {
  const eu = await exigirUsuario();
  if (typeof a?.texto !== "string" || !Array.isArray(a.escolhas)) return "Não conseguimos enviar. Tente de novo.";
  if (!(await cabeMais("avaliacao", `conta ${eu.id}`))) return "Você já avaliou agora há pouco. Obrigado!";
  const erro = await avaliar(eu.id, { nota: a.nota, escolhas: a.escolhas, texto: a.texto, ...deOnde(String(a.medida), (await headers()).get("user-agent") ?? "") });
  if (!erro) revalidatePath("/", "layout");
  return erro;
}
export async function deixarParaDepois(): Promise<void> {
  await adiarAvaliacao((await exigirUsuario()).id);
  revalidatePath("/", "layout");
}

/** Vale para quem está dentro e para quem não conseguiu entrar. */
export async function contarProblema(dados: FormData): Promise<string | null> {
  if (texto(dados, "site")) return "Não conseguimos enviar. Tente de novo.";
  try {
    if (!(await redeDentroDoLimite("relato"))) return DEMAIS;
    const eu = await usuarioAtual();
    const fotos = dados.getAll("foto").filter((f) => f instanceof File);
    const caminho = texto(dados, "video");
    const video = eu && caminho ? await pegarVideo(eu.id, caminho) : null;
    if (caminho && !video) return "O vídeo não chegou. Tire e junte de novo, ou envie sem ele.";
    const erro = await relatar(eu && { id: eu.id, nome: eu.nome, email: (await dadosDaConta(eu.id)).email }, {
      tipo: texto(dados, "tipo"), texto: texto(dados, "texto"), email: texto(dados, "email"),
      fotos: await Promise.all(fotos.map(async (f) => Buffer.from(await f.arrayBuffer()))),
      video: video ?? undefined,
      tela: texto(dados, "tela"), codigo: texto(dados, "codigo"), medida: texto(dados, "medida"),
      navegador: (await headers()).get("user-agent") ?? "",
    }, undefined, guardarVideo);
    // Se não foi, o vídeo espera: a pessoa tenta de novo sem subir outra vez.
    if (!erro && video) after(() => cofre.apagar([caminho]).catch((e) => console.error("Vídeo não apagado", e)));
    return erro;
  } catch (e) {
    console.error("Relato não enviado", e);
    return NAO_FOI(); // sem banco não há limite de envios, então não sai e-mail
  }
}
