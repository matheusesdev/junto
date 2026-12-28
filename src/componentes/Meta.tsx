"use client";

import { useActionState, useState } from "react";
import { novaCartela, type EstadoFormulario } from "@/app/acoes";
import { ajustarMeta, gerarBolinhas, META_MAXIMA, META_MINIMA, milhar, reais, validarMeta } from "@/lib/regras";
import { confirmar } from "./Confirmacao";
import { PressButton } from "./easyui/PressButton";
import { semInternet } from "./useEnvio";
import { useReais } from "./useReais";

const SUGESTOES = [500, 1000, 2000, 5000, 10000];

/** Escolha do valor da cartela: ele ganha os pontos de milhar enquanto a pessoa digita.
 * `parte`: o que falta para a pessoa na meta do casal. Com ela não há o que escolher: a cartela já nasce desse tamanho. */
export function Meta({ inicial, parte = null, botao }: { inicial?: number | null; parte?: number | null; botao: string }) {
  const [estado, enviar, pendente] = useActionState(async (antes: EstadoFormulario, dados: FormData) => {
    const r = await novaCartela(antes, dados).catch((e) => ({ erro: semInternet(e), campos: {} }));
    // O formulário dá lugar à cartela nova: a confirmação vem num aviso.
    if (!r) confirmar("Cartela montada");
    return r;
  }, null);
  const { valor, setValor, texto, campo, digitar } = useReais(parte ?? inicial ?? null);
  // Enquanto digita "2" a caminho de "2.000", ainda não é erro.
  const [conferir, setConferir] = useState(false);

  const problema = valor === null ? "Digite quanto você quer guardar." : validarMeta(valor);
  const erro = problema && (conferir || (valor ?? 0) > META_MAXIMA) ? problema : null;

  function escolher(v: number) {
    setValor(v);
    setConferir(false);
  }

  return (
    <form
      action={enviar}
      className="cf-form cf-meta"
      noValidate
      onSubmit={(e) => {
        if (!problema) return;
        e.preventDefault();
        setConferir(true);
        campo.current?.focus();
      }}
    >
      {parte === null && <><div className="ct-campo">
        <label htmlFor="meta">Valor desta cartela</label>
        <div className={`cf-entrada${erro ? " is-erro" : ""}`} onClick={() => campo.current?.focus()}>
          <span aria-hidden>R$</span>
          <input
            ref={campo}
            id="meta"
            name="meta"
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            style={{ width: `calc(${Math.max(1, texto.length)} * (1ch - .03em) + 2px)` }}
            value={texto}
            onChange={(e) => { digitar(e); setConferir(false); }}
            onBlur={() => setConferir(valor !== null)}
            aria-invalid={erro ? true : undefined}
            aria-describedby="meta-dica"
          />
          <span aria-hidden className="cf-centavos">,00</span>
        </div>
      </div>
      <div className="cf-sugestoes" role="group" aria-label="Valores prontos">
        {SUGESTOES.map((v) => (
          <button key={v} type="button" aria-pressed={valor === v} aria-label={reais(v)} onClick={() => escolher(v)}>{milhar(v)}</button>
        ))}
      </div></>}
      <div className="cf-meta-montar" data-passo="montar">
      <div className="cf-meta-dica" id="meta-dica" aria-live="polite">
        {erro ? (
          <>
            <p className="cf-erro">{erro}</p>
            {valor !== null && <button type="button" className="cf-link" onClick={() => escolher(ajustarMeta(valor))}>Usar {reais(ajustarMeta(valor))}</button>}
          </>
        ) : estado?.erro && !pendente ? (
          <p className="cf-erro">{estado.erro}</p>
        ) : problema ? (
          <p className="cf-dica">De {reais(META_MINIMA)} a {reais(META_MAXIMA)}, terminando em 0 ou 5.</p>
        ) : (
          <p className="cf-dica">Sua cartela terá <b>{gerarBolinhas(valor!).length} bolinhas</b>, de {reais(5)} a {reais(100)}.</p>
        )}
      </div>
      <PressButton type="submit" size="lg" fullWidth fase={pendente ? "indo" : estado?.erro ? "erro" : undefined} indo="Montando…">{botao}</PressButton>
      </div>
    </form>
  );
}
