"use client";

import { Eye, EyeOff, Lock } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef, useState, type ReactNode } from "react";
import type { EstadoFormulario } from "@/app/acoes";
import { forcaDaSenha, problemaNaSenha, problemaNoAceite, problemaNoCadastro, problemaNoConvidado, problemaNoNome, problemaNoEmail, type DadosDoCadastro, type DadosDoConvidado, type Problema } from "@/lib/validar";
import { PressButton } from "./easyui/PressButton";
import { pausa, semInternet } from "./useEnvio";

type Campo = {
  nome: string;
  rotulo: string;
  dica?: string;
  tipo?: "text" | "password" | "email" | "codigo";
  inicial?: string;
  autoComplete?: string;
  /** Mostra a força enquanto a pessoa digita. */
  forca?: boolean;
  opcional?: boolean;
  /** Só para ler: já veio certo. */
  fixo?: boolean;
};

/** O que dá para conferir antes de enviar. O servidor confere de novo. */
const CONFERIR = {
  aceite: problemaNoAceite,
  nome: (v: Record<string, string>) => problemaNoNome(v as { nome: string; sobrenome: string }),
  cadastro: (v: Record<string, string>) => problemaNoCadastro(v as DadosDoCadastro),
  convidado: (v: Record<string, string>) => problemaNoConvidado(v as DadosDoConvidado, v.email),
  email: (v: Record<string, string>) => problemaNoEmail(v.email, v.confirmaEmail),
  senha: (v: Record<string, string>) => problemaNaSenha(v.senha, v.confirmaSenha),
};

const CAIXAS = [
  { nome: "maior", texto: "Tenho 18 anos ou mais." },
  { nome: "aceite", texto: <>Li a <a href="/privacidade" target="_blank">Política de privacidade</a> e aceito os <a href="/termos" target="_blank">Termos de uso</a>.</> },
];

export function Formulario({ acao, campos, botao, enviando, conferir, caixas, feito, pronto, children }: {
  acao: (e: EstadoFormulario, d: FormData) => Promise<EstadoFormulario>;
  campos: Campo[];
  botao: string;
  enviando: string;
  conferir?: keyof typeof CONFERIR;
  /** As duas caixas dos termos, logo antes do botão. */
  caixas?: boolean;
  /** Para quando a página continua a mesma: o botão mostra `feito` e só então chama `pronto`. */
  feito?: string;
  pronto?: () => void;
  children?: ReactNode;
}) {
  const [ok, setOk] = useState(false);
  const [estado, enviar, pendente] = useActionState(async (antes: EstadoFormulario, dados: FormData) => {
    const r = await acao(antes, dados).catch((e): EstadoFormulario => ({ erro: semInternet(e), campos: Object.fromEntries([...dados].filter(([k]) => !/senha/i.test(k)).map(([k, v]) => [k, String(v)])) }));
    if (r || !pronto) return r;
    setOk(true);
    navigator.vibrate?.(12);
    await pausa();
    pronto();
    return r;
  }, null);
  const [daqui, setDaqui] = useState<Problema | null>(null);
  const [visiveis, setVisiveis] = useState(false);
  const [valores, setValores] = useState<Record<string, string>>({});
  const form = useRef<HTMLFormElement>(null);
  const problema = daqui ?? estado;
  useEffect(() => {
    if (problema?.campo) form.current?.querySelector<HTMLInputElement>(`[name="${problema.campo}"]`)?.focus();
  }, [problema]);
  const primeiraSenha = campos.find((c) => c.tipo === "password")?.nome;
  return (
    <form ref={form} action={enviar} noValidate={Boolean(conferir)} className="cf-form" onSubmit={(e) => {
      // Sem deixar o navegador limpar o que já foi digitado quando volta um erro.
      e.preventDefault();
      if (pendente) return;
      const dados = new FormData(e.currentTarget);
      const achado = conferir ? CONFERIR[conferir](Object.fromEntries([...dados].map(([k, v]) => [k, String(v)]))) : null;
      setDaqui(achado);
      if (!achado) startTransition(() => enviar(dados));
    }}>
      {campos.map((c) => {
        const errado = problema?.campo === c.nome ? problema.erro : null;
        const forca = c.forca ? forcaDaSenha(valores[c.nome] ?? "", [valores.nome, valores.sobrenome, valores.email?.split("@")[0]].filter((x): x is string => Boolean(x))) : null;
        return (
          <div className="ct-campo" key={c.nome}>
            <label htmlFor={c.nome}>{c.rotulo}{c.opcional && <span className="cf-opcional"> (se quiser)</span>}</label>
            <div className={`cf-entrada${errado ? " is-errado" : ""}${c.fixo ? " is-fixo" : ""}`}>
              <input
                id={c.nome}
                name={c.nome}
                type={c.tipo === "password" ? (visiveis ? "text" : "password") : c.tipo === "email" ? "email" : "text"}
                inputMode={c.tipo === "codigo" ? "numeric" : undefined}
                maxLength={c.tipo === "codigo" ? 9 : undefined}
                className={c.tipo === "codigo" ? "cf-seis" : undefined}
                autoComplete={c.autoComplete ?? "off"}
                autoCapitalize={c.nome === "nome" || c.nome === "sobrenome" ? "words" : "none"}
                autoCorrect="off"
                spellCheck={false}
                defaultValue={estado?.campos[c.nome] ?? c.inicial}
                onChange={(e) => { const { value } = e.target; setValores((v) => ({ ...v, [c.nome]: value })); if (daqui?.campo === c.nome) setDaqui(null); }}
                aria-invalid={errado ? true : undefined}
                aria-describedby={[errado && `${c.nome}-erro`, forca?.nota && `${c.nome}-forca`, c.dica && `${c.nome}-dica`].filter(Boolean).join(" ") || undefined}
                required={!c.opcional}
                readOnly={c.fixo}
              />
              {c.fixo && <Lock size={18} aria-hidden />}
              {c.nome === primeiraSenha && (
                <button type="button" className="cf-olho" aria-label={visiveis ? "Esconder a senha" : "Mostrar a senha"} onClick={() => setVisiveis(!visiveis)}>{visiveis ? <EyeOff aria-hidden /> : <Eye aria-hidden />}</button>
              )}
            </div>
            {forca && forca.nota > 0 && (
              <div className="cf-forca" id={`${c.nome}-forca`} data-nota={forca.nota}>
                <span aria-hidden>{[1, 2, 3, 4].map((n) => <i key={n} className={n <= forca.nota ? "is-cheio" : undefined} />)}</span>
                {!errado && <p className="cf-dica" aria-live="polite"><b>Senha {forca.nome.toLowerCase()}.</b> {forca.dica}</p>}
              </div>
            )}
            {errado && <p className="cf-erro" id={`${c.nome}-erro`} role="alert">{errado}</p>}
            {c.dica && !errado && !forca?.nota && <p className="cf-dica" id={`${c.nome}-dica`}>{c.dica}</p>}
          </div>
        );
      })}
      {caixas && CAIXAS.map(({ nome, texto }) => {
        const errado = problema?.campo === nome ? problema.erro : null;
        return (
          <div className="cf-caixa" key={nome}>
            <input type="checkbox" id={nome} name={nome} value="sim" defaultChecked={estado?.campos[nome] === "sim"} required aria-invalid={errado ? true : undefined} aria-describedby={errado ? `${nome}-erro` : undefined}
              onChange={() => { if (daqui?.campo === nome) setDaqui(null); }} />
            <label htmlFor={nome}>{texto}</label>
            {errado && <p className="cf-erro" id={`${nome}-erro`} role="alert">{errado}</p>}
          </div>
        );
      })}
      <p className="cf-erro" role="alert">{problema && ![...campos, ...(caixas ? CAIXAS : [])].some((c) => c.nome === problema.campo) ? problema.erro : null}</p>
      <PressButton type="submit" size="lg" fullWidth fase={ok ? "ok" : pendente ? "indo" : estado?.erro ? "erro" : undefined} indo={enviando} feito={feito}>{botao}</PressButton>
      {children}
    </form>
  );
}
