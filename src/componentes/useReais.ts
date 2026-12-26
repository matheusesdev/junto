import { useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import { lerMeta, milhar } from "@/lib/regras";

const digitos = (t: string) => t.replace(/\D/g, "").length;

/** Campo de valor que ganha os pontos de milhar enquanto a pessoa digita, sem o cursor pular. */
export function useReais(inicial: number | null) {
  const [valor, setValor] = useState<number | null>(inicial);
  const campo = useRef<HTMLInputElement>(null);
  const cursor = useRef<number | null>(null); // quantos dígitos ficam à direita dele
  const texto = valor === null ? "" : milhar(valor);

  function digitar(e: ChangeEvent<HTMLInputElement>) {
    const { value, selectionStart } = e.target;
    let antes = value.slice(0, selectionStart ?? value.length);
    const depois = value.slice(antes.length);
    // Apagar só o ponto não mudaria nada: apaga o dígito que está antes dele.
    if ((e.nativeEvent as InputEvent).inputType === "deleteContentBackward" && value.length < texto.length && digitos(value) === digitos(texto))
      antes = antes.replace(/\d\D*$/, "");
    cursor.current = digitos(depois);
    setValor(lerMeta(antes + depois));
  }

  useLayoutEffect(() => {
    const el = campo.current;
    if (cursor.current === null || !el || document.activeElement !== el) return;
    let i = el.value.length;
    for (let faltam = cursor.current; i > 0 && faltam > 0; i--) if (/\d/.test(el.value[i - 1])) faltam--;
    el.setSelectionRange(i, i);
    cursor.current = null;
  });

  return { valor, setValor, texto, campo, digitar };
}
