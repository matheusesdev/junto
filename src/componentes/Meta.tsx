"use client";

import { useActionState, useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import { novaCartela } from "@/app/acoes";
import { ajustarMeta, gerarBolinhas, lerMeta, META_MAXIMA, META_MINIMA, milhar, reais, validarMeta } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";

const SUGESTOES = [500, 1000, 2000, 5000, 10000];
const digitos = (t: string) => t.replace(/\D/g, "").length;

/** Escolha da meta: o valor ganha os pontos de milhar enquanto a pessoa digita. */
export function Meta({ inicial, botao }: { inicial?: number; botao: string }) {
  const [estado, enviar, pendente] = useActionState(novaCartela, null);
  const [valor, setValor] = useState<number | null>(inicial ?? null);
  // Enquanto digita "2" a caminho de "2.000", ainda não é erro.
  const [conferir, setConferir] = useState(false);
  const campo = useRef<HTMLInputElement>(null);
  const cursor = useRef<number | null>(null); // quantos dígitos ficam à direita dele

  const texto = valor === null ? "" : milhar(valor);
  const problema = valor === null ? "Digite quanto você quer guardar." : validarMeta(valor);
  const erro = problema && (conferir || (valor ?? 0) > META_MAXIMA) ? problema : null;

  function digitar(e: ChangeEvent<HTMLInputElement>) {
    const { value, selectionStart } = e.target;
    let antes = value.slice(0, selectionStart ?? value.length);
    const depois = value.slice(antes.length);
    // Apagar só o ponto não mudaria nada: apaga o dígito que está antes dele.
    if ((e.nativeEvent as InputEvent).inputType === "deleteContentBackward" && value.length < texto.length && digitos(value) === digitos(texto))
      antes = antes.replace(/\d\D*$/, "");
    cursor.current = digitos(depois);
    setValor(lerMeta(antes + depois));
    setConferir(false);
  }

  useLayoutEffect(() => {
    const el = campo.current;
    if (cursor.current === null || !el || document.activeElement !== el) return;
    let i = el.value.length;
    for (let faltam = cursor.current; i > 0 && faltam > 0; i--) if (/\d/.test(el.value[i - 1])) faltam--;
    el.setSelectionRange(i, i);
    cursor.current = null;
  });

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
      <div className="ct-campo">
        <label htmlFor="meta">Sua meta</label>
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
            onChange={digitar}
            onBlur={() => setConferir(valor !== null)}
            aria-invalid={erro ? true : undefined}
            aria-describedby="meta-dica"
          />
          <span aria-hidden className="cf-centavos">,00</span>
        </div>
      </div>
      <div className="cf-sugestoes" role="group" aria-label="Metas prontas">
        {SUGESTOES.map((v) => (
          <button key={v} type="button" aria-pressed={valor === v} aria-label={reais(v)} onClick={() => escolher(v)}>{milhar(v)}</button>
        ))}
      </div>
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
      <PressButton type="submit" size="lg" fullWidth disabled={pendente}>{pendente ? "Montando…" : botao}</PressButton>
    </form>
  );
}
