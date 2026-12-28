import "@fontsource-variable/inter";
import "./painel.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Palavra } from "@/componentes/Marca";
import { Abrir } from "@/componentes/painel/Abrir";
import { OutraConta } from "@/componentes/painel/OutraConta";
import { Aviso } from "@/componentes/painel/Aviso";
import { Abas, AoVivo, Buscar } from "@/componentes/painel/Moldura";
import { Tracos } from "@/componentes/painel/Pecas";
import { contar } from "@/lib/mensagens";
import { resumo, saude, tudoBem } from "@/lib/numeros";
import { donoAtual } from "@/lib/painel";
import { haQuanto, iniciais } from "@/lib/quando";
import { usuarioAtual } from "@/lib/sessao";
import { TIPOS_DE_MENSAGEM, type TipoDeMensagem } from "@/lib/validar";
import { trancarPainel } from "./acoes";

export const metadata: Metadata = { title: "Painel do dono" };
export const viewport: Viewport = { themeColor: "#eceef0" };

export default async function Moldura({ children }: { children: ReactNode }) {
  const dono = await donoAtual();
  if (!dono) return <div className="pn pn-porta"><OutraConta nome={(await usuarioAtual())!.nome} /></div>;
  if (!dono.aberto) return <div className="pn pn-porta"><Abrir nome={dono.nome} /></div>;
  const [c, r, s] = await Promise.all([contar(), resumo(), saude()]);
  const bem = tudoBem(s);
  const sistema = [
    { nome: "Site", bem: bem.erros, valor: bem.erros ? "Sem erros" : `${s.errosNoDia} hoje` },
    { nome: "Tarefas", bem: bem.sinal, valor: s.sinal ? haQuanto(s.sinal) : "Paradas" },
    { nome: "Cópia", bem: bem.copia, valor: s.copia ? haQuanto(s.copia) : "Nenhuma" },
  ];
  return (
    <div className="pn">
      <AoVivo />
      <Aviso />
      <div className="pn-app">
        <aside className="pn-lado">
          <Link href="/painel" className="pn-marca"><Palavra /><small>Painel do dono</small></Link>
          <Buscar />
          <Abas novas={c.nova} agora={r.agora} alerta={Object.values(bem).some((b) => !b)} />
          <section>
            <h2>Esperando resposta</h2>
            <ul className="pn-mini">
              {(Object.keys(TIPOS_DE_MENSAGEM) as TipoDeMensagem[]).map((t) => (
                <li key={t}><Link href={`/painel?tipo=${t}`}><i className={`pn-quadro is-${t}`} />{TIPOS_DE_MENSAGEM[t]}<span>{c.tipos[t]}</span></Link></li>
              ))}
            </ul>
          </section>
          <section>
            <h2>Sistema</h2>
            <ul className="pn-mini">
              {sistema.map((x) => <li key={x.nome}><Link href="/painel/saude"><i className={`pn-ponto${x.bem ? " is-bem" : " is-mal"}`} />{x.nome}<span className={x.bem ? "" : "is-mal"}>{x.valor}</span></Link></li>)}
            </ul>
          </section>
          <div className="pn-cota">
            <p>E-mails do dia <b>{s.emails} de {s.limite}</b></p>
            <Tracos de={24} cheios={Math.ceil((s.emails / s.limite) * 24)} />
            <small>{bem.emails ? `Ainda cabem ${s.limite - s.emails}` : "Perto do limite do Gmail"}</small>
          </div>
          <div className="pn-eu">
            <span className="pn-rosto">{iniciais(dono.nome)}</span>
            <p><b>{dono.nome}</b><small>Cuida do Juntô</small></p>
            <form action={trancarPainel}><button type="submit">Trancar</button></form>
          </div>
        </aside>
        <main className="pn-meio">{children}</main>
      </div>
    </div>
  );
}
