import { describe, expect, it } from "vitest";
import { emailValido, forcaDaSenha, problemaNoCadastro } from "@/lib/validar";

describe("cadastro: o que a tela aceita", () => {
  const bom = { nome: "Ana", sobrenome: "d'Ávila Souza-Lima", email: "Ana@Exemplo.com ", confirmaEmail: "ana@exemplo.com", senha: "girassol na janela", confirmaSenha: "girassol na janela", maior: "sim", aceite: "sim" };
  it("aceita o certo e aponta o campo errado", () => {
    expect(problemaNoCadastro(bom)).toBeNull();
    const campo = (d: Partial<typeof bom>) => problemaNoCadastro({ ...bom, ...d })?.campo;
    expect(campo({ nome: " " })).toBe("nome");
    expect(campo({ nome: "veja site.com" })).toBe("nome");
    expect(campo({ nome: "Ana\nBcc: x@y.com" })).toBe("nome");
    expect(campo({ sobrenome: "" })).toBe("sobrenome");
    expect(campo({ email: "ana@exemplo" })).toBe("email");
    expect(campo({ confirmaEmail: "ana@exemplo.com.br" })).toBe("confirmaEmail");
    expect(campo({ senha: "curta", confirmaSenha: "curta" })).toBe("senha");
    expect([campo({ maior: "" }), campo({ aceite: undefined })]).toEqual(["maior", "aceite"]);
    expect(campo({ confirmaSenha: "girassol na janel" })).toBe("confirmaSenha");
  });
  it("e-mail: formatos", () => {
    for (const e of ["a@b.co", "ana.b+x@sub.exemplo.com.br"]) expect(emailValido(e)).toBe(true);
    for (const e of ["", "a", "a@b", "a b@c.com", "a@b..com", "a@-b.com", "a@b.com,c@d.com", "<a@b.com>", "joão@b.com", `${"a".repeat(250)}@b.com`]) expect(emailValido(e)).toBe(false);
  });
  it("força: o previsível é fraco, mesmo com símbolos", () => {
    const nota = (s: string, p?: string[]) => forcaDaSenha(s, p).nota;
    for (const s of ["12345678", "aaaaaaaa", "abcdefgh", "senha123", "Senha@2026", "Qwerty123!", "87654321", "teamo123", "11223344"]) expect([s, nota(s)]).toEqual([s, 1]);
    expect(nota("matheus1995", ["Matheus"])).toBe(1);
    expect(nota("matheus1995")).toBeGreaterThan(1);
    expect(nota("kx7Tq2pd")).toBeGreaterThanOrEqual(2);
    for (const s of ["girassol na janela", "Vx9$kLm2#pQw8"]) expect([s, nota(s)]).toEqual([s, 4]);
    expect(forcaDaSenha("")).toEqual({ nota: 0, nome: "", dica: null });
  });
});
