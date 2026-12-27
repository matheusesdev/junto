import { X509Certificate } from "node:crypto";
import { expect, it } from "vitest";
import { conexao } from "@/lib/conexao.mjs";

it("conexão: confere o certificado do Supabase e deixa os outros bancos como estão", () => {
  const c = conexao("postgres://junto.abc:s%40nha@aws-1-sa-east-1.pooler.supabase.com:6543/postgres?sslmode=require");
  expect(c.connectionString).toBe("postgres://junto.abc:s%40nha@aws-1-sa-east-1.pooler.supabase.com:6543/postgres");
  expect(c.ssl?.rejectUnauthorized).toBe(true);
  expect(new X509Certificate(c.ssl!.ca).subject).toContain("Supabase Root 2021 CA");
  expect(conexao("postgres://a:b@localhost/x")).toEqual({ connectionString: "postgres://a:b@localhost/x" });
  expect(conexao("postgres://a:b@pooler.supabase.com.outro.com/x").ssl).toBeUndefined();
  expect(() => conexao(undefined)).toThrow(/DATABASE_URL/);
});
