# Cofrinho a dois: plano

**Spec:** ../specs/2026-12-26-cofrinho-a-dois-design.md
**Arquitetura:** regras puras em `src/lib/regras.ts`; acesso ao banco em `contas.ts` e `cartelas.ts`; ações do servidor validam a sessão e chamam essas funções; páginas só exibem.

- [x] 1. `regras.ts`: `gerarBolinhas(meta)`, `calcularPlacar(marcas, ids)`, `campeoes(marcas, ids, mesAtual)`, com testes (soma exata, limites, empate, sequência na virada do ano)
- [x] 2. Banco: `sql/001_inicial.sql`, `contas.ts`, `cartelas.ts`, testes em Postgres real (terceira conta, marcar a do outro, toque duplo, nova cartela antes da hora)
- [x] 3. Telas: entrar, criar conta, minha cartela, nós dois, cartela do outro, ranking
- [x] 4. Conferência no navegador em tamanho de celular e computador

**Pontos de atenção:** toque duplo; duas criações de conta simultâneas; dia às 23h em São Paulo (UTC já virou); parceiro ainda sem conta; muitas senhas erradas.
