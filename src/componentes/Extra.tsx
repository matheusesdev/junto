"use client";

import { useState } from "react";
import type { Bolinha } from "@/lib/cartelas";
import { escolherBolinhas } from "@/lib/extra";
import { milhar, reais } from "@/lib/regras";
import { PressButton } from "./easyui/PressButton";
import { SettleModal } from "./easyui/SettleModal";
import { useReais } from "./useReais";

const somar = (l: Bolinha[]) => l.reduce((a, b) => a + b.valor, 0);

/** Do valor às bolinhas que somam ele. `inicial` já vem no campo. */
export function EscolherBolinhas({ bolinhas, marcar, inicial = null }: { bolinhas: Bolinha[]; inicial?: number | null; marcar: (escolhidas: Bolinha[]) => void }) {
  const { valor, texto, campo, digitar } = useReais(inicial);
  const [erro, setErro] = useState<string | null>(null);
  const escolhidas = escolherBolinhas(bolinhas, valor ?? 0);
  const soma = somar(escolhidas);
  const sobra = (valor ?? 0) - soma;
  const grupos = [...new Set(escolhidas.map((b) => b.valor))].map((v) => ({ valor: v, quantas: escolhidas.filter((b) => b.valor === v).length }));
  const acaba = soma > 0 && soma === somar(bolinhas.filter((b) => !b.marcada));
  return (
    <form className="cf-form" onSubmit={(e) => {
      e.preventDefault();
      if (!valor) return setErro("Digite quanto entrou.");
      if (!soma) return setErro("Não há bolinha em aberto que caiba nesse valor.");
      marcar(escolhidas);
    }}>
      <div className="ct-campo">
        <label htmlFor="extra">Quanto você vai guardar</label>
        <div className="cf-entrada">
          <span aria-hidden>R$</span>
          <input ref={campo} id="extra" inputMode="numeric" autoComplete="off" value={texto} onChange={(e) => { setErro(null); digitar(e); }} />
        </div>
      </div>
      <div className="cf-extra" aria-live="polite">
        {soma > 0 && (
          <>
            <ul>
              {grupos.map((g) => (
                <li key={g.valor}><span className="cf-bola cf-ovo cheia" data-v={g.valor} aria-hidden>{g.valor}</span><span className="ct-num"><span className="ct-oculto">{g.quantas} de {reais(g.valor)}</span><span aria-hidden>× {milhar(g.quantas)}</span></span></li>
              ))}
            </ul>
            <p>
              {escolhidas.length === 1 ? "É 1 bolinha" : `São ${escolhidas.length} bolinhas`}, somando <b>{reais(soma)}</b>.
              {acaba ? ` Com isso você completa a cartela!${sobra ? ` Os outros ${reais(sobra)} ficam para a próxima.` : ""}`
                : sobra > 0 ? ` Os ${reais(sobra)} que sobram não fecham com as bolinhas em aberto.` : ""}
            </p>
          </>
        )}
        {!soma && valor ? <p>Não há bolinha em aberto que caiba em {reais(valor)}.</p> : null}
      </div>
      <p className="cf-erro" role="alert">{erro}</p>
      <PressButton type="submit" size="lg" fullWidth>{soma ? `Guardar ${reais(soma)}` : "Guardar"}</PressButton>
    </form>
  );
}

/** Marca de uma vez as bolinhas que somam um dinheiro que entrou de surpresa. */
export function Extra({ bolinhas, marcar }: { bolinhas: Bolinha[]; marcar: (escolhidas: Bolinha[]) => void }) {
  const [aberta, setAberta] = useState(false);
  if (bolinhas.every((b) => b.marcada)) return null;
  return (
    <>
      <button type="button" className="cf-link" data-passo="extra" onClick={() => setAberta(true)}>Entrou um dinheiro extra?</button>
      <SettleModal open={aberta} onClose={() => setAberta(false)} title="Dinheiro extra" description="13º, presente, uma venda: digite o valor e as bolinhas são marcadas de uma vez.">
        <EscolherBolinhas bolinhas={bolinhas} marcar={(e) => { setAberta(false); marcar(e); }} />
      </SettleModal>
    </>
  );
}
