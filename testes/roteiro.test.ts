import { describe, expect, test } from "vitest";
import { falaDoTreino, jaFeito, podePular, retomar, roteiro, type Situacao } from "../src/lib/roteiro";

const nova: Situacao = { eu: "Eva", par: null, convidou: false, objetivo: null, proposta: false, temCartela: false, temMarcas: false };
const chaves = (s: Situacao) => roteiro(s).map((p) => p.chave);

describe("passeio guiado", () => {
  test("quem chega primeiro cria a meta, a cartela e vê o convite", () => {
    expect(chaves(nova).slice(0, 6)).toEqual(["nome", "valor", "divisao", "salvar", "cartela", "montar"]);
    expect(chaves(nova)).toContain("convite");
    expect(podePular(nova)).toBe(false);
  });
  test("quem chega depois encontra a meta pronta e a divisão para responder", () => {
    const s = { ...nova, par: "Gil", objetivo: { nome: "Casa", valor: 40000 }, proposta: true };
    expect(chaves(s).slice(0, 4)).toEqual(["meta", "proposta", "cartela", "montar"]);
    expect(chaves(s)).not.toContain("convite");
    expect(jaFeito("proposta", { ...s, proposta: false })).toBe(true);
  });
  test("os passos da meta somem quando ela existe, mesmo criada pelo par", () => {
    const s = { ...nova, objetivo: { nome: "Casa", valor: 40000 } };
    for (const c of ["nome", "valor", "divisao", "salvar"]) expect(jaFeito(c, s)).toBe(true);
    expect(jaFeito("montar", s)).toBe(false);
  });
  test("cada passo sem botão pede algo que a tela consegue concluir", () => {
    for (const p of roteiro(nova)) if (p.botao === null) expect(jaFeito(p.chave, { ...nova, objetivo: { nome: "x", valor: 100 }, temCartela: true })).toBe(true);
  });
  test("passo de digitar nunca aponta para a página: o teclado do iPhone moveria o alvo", () => {
    const digita = roteiro(nova).filter((p) => p.campo);
    expect(digita.map((p) => p.campo)).toEqual(["nome", "valor", "cartela"]);
    for (const p of digita) expect(p.alvo).toBeUndefined();
  });
  test("recarregar no meio da meta volta ao nome, porque o que estava escrito se perdeu", () => {
    const passos = roteiro(nova);
    for (const c of ["nome", "valor", "divisao", "salvar"]) expect(retomar(c, passos)).toBe("nome");
    expect(retomar("pote", passos)).toBe("pote");
    expect(retomar("fim", passos)).toBe("fim");
    expect(retomar(null, passos)).toBe("oi");
    expect(retomar("nao-existe", passos)).toBe("oi");
  });
  test("treino diz quanto falta e quanto passou", () => {
    expect(falaDoTreino(20, 35)).toContain("15");
    expect(falaDoTreino(50, 35)).toContain("Passou");
    expect(falaDoTreino(35, 35)).toContain("Isso");
  });
});
