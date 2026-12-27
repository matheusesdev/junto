import Link from "next/link";
import { cadastrar } from "@/app/acoes";
import { Formulario } from "./Formulario";

/** O mesmo cadastro para quem chega sozinho e para quem chega por um convite. */
export function CriarConta({ convite }: { convite?: string }) {
  return (
    <Formulario
      acao={cadastrar}
      conferir="cadastro"
      caixas
      botao="Criar conta"
      enviando="Enviando o código…"
      campos={[
        { nome: "nome", rotulo: "Nome", autoComplete: "given-name", dica: "É como você aparece no ranking." },
        { nome: "sobrenome", rotulo: "Sobrenome", autoComplete: "family-name" },
        { nome: "email", rotulo: "E-mail", tipo: "email", autoComplete: "email", dica: "Vamos mandar um código para ele." },
        { nome: "confirmaEmail", rotulo: "Confirme o e-mail", tipo: "email", autoComplete: "off" },
        { nome: "senha", rotulo: "Senha", tipo: "password", autoComplete: "new-password", forca: true, dica: "Pelo menos 8 caracteres." },
        { nome: "confirmaSenha", rotulo: "Confirme a senha", tipo: "password", autoComplete: "new-password" },
      ]}
    >
      <input className="cf-isca" type="text" name="site" tabIndex={-1} autoComplete="off" aria-hidden />
      {convite && <input type="hidden" name="convite" value={convite} />}
      <Link className="cf-link justify-self-center" href={convite ? `/entrar?convite=${convite}` : "/entrar"}>Já tenho conta</Link>
    </Formulario>
  );
}
