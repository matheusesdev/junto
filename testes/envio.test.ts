import { UnrecognizedActionError } from "next/dist/client/components/unrecognized-action-error";
import { describe, expect, it } from "vitest";
import { ANTIGA, motivo, semInternet } from "@/componentes/useEnvio";

describe("o que dizer quando o envio falha", () => {
  const antiga = new UnrecognizedActionError("Server Action was not found");
  it("página aberta desde antes de uma publicação: pede para recarregar, e não culpa a internet", () => {
    expect(motivo(antiga, "Verifique a internet.")).toBe(ANTIGA);
    expect(semInternet(antiga)).toBe(ANTIGA);
  });
  it("sem internet continua como era", () => {
    const rede = new TypeError("Failed to fetch");
    expect(motivo(rede, "Verifique a internet.")).toBe("Verifique a internet.");
    expect(semInternet(rede)).toMatch(/internet/);
  });
  it("outros erros, e a troca de página, seguem o caminho deles", () => {
    const outro = new Error("NEXT_REDIRECT");
    expect(() => semInternet(outro)).toThrow(outro);
  });
});
