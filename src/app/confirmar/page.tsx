import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { confirmarCodigo, desistirDoPedido } from "@/app/acoes";
import { Documentos } from "@/componentes/Documento";
import { Formulario } from "@/componentes/Formulario";
import { Porta } from "@/componentes/Porta";
import { Reenviar } from "@/componentes/Reenviar";
import { pedidoDe } from "@/lib/cadastro";
import { pedidoAtual } from "@/lib/sessao";

export const metadata: Metadata = { title: "Digite o código" };

export default async function Pagina() {
  const token = await pedidoAtual();
  const pedido = token ? await pedidoDe(token) : null;
  if (!pedido) redirect("/entrar");
  const senha = pedido.tipo === "senha";
  return (
    <Porta titulo="Veja seu e-mail" texto={senha ? `Se ${pedido.email} tiver uma conta, o código chega em instantes.` : `Mandamos um código para ${pedido.email}.`}>
      <Formulario
        acao={confirmarCodigo}
        conferir={senha ? "senha" : undefined}
        botao={senha ? "Trocar a senha" : "Confirmar"}
        enviando="Conferindo…"
        campos={[
          { nome: "codigo", rotulo: "Código de 6 números", tipo: "codigo", autoComplete: "one-time-code", dica: "Não chegou? Olhe também no spam." },
          ...(senha ? [
            { nome: "senha", rotulo: "Senha nova", tipo: "password", autoComplete: "new-password", forca: true, dica: "Pelo menos 8 caracteres." },
            { nome: "confirmaSenha", rotulo: "Confirme a senha nova", tipo: "password", autoComplete: "new-password" },
          ] as const : []),
        ]}
      />
      <Reenviar />
      <form action={desistirDoPedido}><button type="submit" className="cf-link">{senha ? "Voltar" : "Errei o e-mail"}</button></form>
      <Documentos ajuda="/confirmar" />
    </Porta>
  );
}
