# Cofrinho a dois

Sistema web para um casal juntar dinheiro competindo. Cada um marca as bolinhas da própria cartela; os dois veem o total somado e o ranking. Só registra valores, não movimenta dinheiro.

## Rodar

Precisa de Node 22 e Postgres.

1. Copie `.env.example` para `.env.local` e preencha.
2. `npm install`
3. `DATABASE_URL=... npm run migrar` cria as tabelas (pode repetir sem risco).
4. `npm run dev`

As duas pessoas criam a conta em `/criar-conta` com o `CODIGO_CONVITE`. Depois da segunda, o cadastro fecha.

## Visual

- Estilo Carteira da skill [estilo-mongarde](https://github.com/xCONEx/estilo-mongarde), inspirado no trabalho de Matheus Mongarde (MIT). CSS original em `src/app/carteira.css`; ajustes daqui em `src/app/estilo.css`.
- Componentes [EasyUI](https://github.com/Surajmaurya1/easyui), de Suraj Maurya (MIT), em `src/componentes/easyui/`, com textos em português.
- Licenças em `licencas/`.

## Testes

`DATABASE_URL_TESTE=postgres://.../cofrinho_teste npm test`

Os testes de banco **apagam tudo** no banco indicado e só rodam se o nome dele terminar em `_teste`. Sem a variável, são pulados.

## Onde fica cada coisa

- `src/lib/regras.ts`: montagem da cartela, placar e campeões
- `src/lib/contas.ts` e `cartelas.ts`: acesso ao banco
- `src/app/acoes.ts`: tudo que grava dados
- `sql/`: tabelas
