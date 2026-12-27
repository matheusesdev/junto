import Link from "next/link";
import { cadastrar, entrarConvidado } from "@/app/acoes";
import { Formulario } from "./Formulario";

const ISCA = <input className="cf-isca" type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden />;
const SENHAS = [
  { nome: "senha", rotulo: "Senha", tipo: "password", autoComplete: "new-password", forca: true, dica: "Pelo menos 8 caracteres." },
  { nome: "confirmaSenha", rotulo: "Confirme a senha", tipo: "password", autoComplete: "new-password" },
] as const;
const NOMES = [
  { nome: "nome", rotulo: "Nome", autoComplete: "given-name", dica: "É como você aparece no ranking." },
  { nome: "sobrenome", rotulo: "Sobrenome", autoComplete: "family-name" },
];

/** O mesmo cadastro para quem chega sozinho e para quem chega por um link. Quem chega sozinho já pode chamar o par. */
export function CriarConta({ convite }: { convite?: string }) {
  return (
    <Formulario
      acao={cadastrar}
      conferir="cadastro"
      caixas
      botao="Criar conta"
      enviando="Enviando o código…"
      campos={[
        ...NOMES,
        { nome: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email", dica: "Vamos mandar um código para ele." },
        { nome: "confirmaEmail", rotulo: "Confirme o e-mail", tipo: "email", autoComplete: "off" },
        ...SENHAS,
        ...(convite ? [] : [{ nome: "emailPar", rotulo: "E-mail do seu par", tipo: "email" as const, opcional: true, dica: "Mandamos o convite por você. Seu par só escolhe o nome e a senha." }]),
      ]}
    >
      {ISCA}
      {convite && <input type="hidden" name="convite" value={convite} />}
      <Link className="cf-link justify-self-center" href={convite ? `/entrar?convite=${convite}` : "/entrar"}>Já tenho conta</Link>
    </Formulario>
  );
}

/** Quem abriu o convite pela mensagem: o e-mail já vem preenchido e confirmado, então falta só o nome e a senha. */
export function ContaDoConvidado({ convite, prova, email }: { convite: string; prova: string; email: string }) {
  return (
    <Formulario
      acao={entrarConvidado}
      conferir="convidado"
      caixas
      botao="Entrar no Juntô"
      enviando="Entrando…"
      campos={[{ nome: "email", rotulo: "Seu e-mail", tipo: "email", autoComplete: "username", inicial: email, fixo: true }, ...NOMES, ...SENHAS]}
    >
      {ISCA}
      <input type="hidden" name="convite" value={convite} />
      <input type="hidden" name="prova" value={prova} />
      <Link className="cf-link justify-self-center" href={`/convite/${convite}`}>Usar outro e-mail</Link>
    </Formulario>
  );
}
