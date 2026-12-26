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
- Pote 3D em three.js (MIT): física em `src/lib/fisica.ts`, cena em `src/componentes/pote/`. Carrega depois da página, para de desenhar quando as bolinhas param e some se o aparelho não tiver WebGL.
- Troféus: as 30 regras ficam em `src/lib/trofeus.ts` e são calculadas das bolinhas; a tabela `trofeus` guarda só o que já foi comemorado. A taça 3D, a cerimônia e os sons (feitos na hora, sem arquivo) estão em `src/componentes/trofeu/`. Desmarcar devolve o troféu que deixou de valer.
- Pote e retiradas: o que há no pote é a soma das bolinhas menos as retiradas (`src/lib/pote.ts`). Retirar não desmarca bolinhas nem mexe em ranking e troféus. Gasto no próprio objetivo não baixa a barra dele; em outra coisa, baixa. A conferência compara o contado com o saldo daquela hora.
- Desafio da semana: `src/lib/desafios.ts`, um por semana em ordem fixa, calculado das bolinhas dos dois. O banco guarda só até qual semana cada um já comemorou.
- Placar: as disputas de dinheiro comparam a parte da meta de cada um, não os reais (`calcularPlacar`). Duas casas decimais, as mesmas que aparecem na tela.
- Caminho do objetivo: uma foto e uma frase em 25, 50, 75 e 100% (tabela `marcos`). `base` diz de qual objetivo é cada foto; as dos anteriores viram álbuns só de leitura.
- Retrospectiva: calculada das bolinhas em `src/lib/retrospectiva.ts`, abre em 15 de dezembro. A imagem final é desenhada no próprio aparelho (`src/componentes/retrospectiva/cartaz.ts`).
- Movimento guiado pelas skills de motion da LottieFiles, de Emil Kowalski e do Impeccable. Quem pede menos movimento no aparelho recebe só trocas de cor e opacidade.
- Licenças em `licencas/`.

## Tempo real e avisos

- Com o site aberto, `/novidades` é consultado a cada 2,5 s e a tela só é refeita se algo mudou. Para com a tela escondida ou após 10 minutos sem toque.
- Avisos no celular usam Web Push (`src/lib/avisos.ts`, `public/sw.js`). Saem 8 s depois da última marcação, juntando toques seguidos. No iPhone, só com o site na tela de início.
- Lembretes: a Vercel chama `/lembretes` de hora em hora, das 8h às 22h de São Paulo (`vercel.json`), com o `CRON_SECRET`. Repetir a chamada não repete o aviso.
- A notificação de uma provocação nunca traz a frase; ela só aparece dentro do Cofrinho.
- Relatório: `/copia` (Excel) e `/copia/pdf` usam os mesmos números, de `src/lib/relatorio.ts`. A planilha é escrita por `src/lib/xlsx.ts`, com fórmulas que somam a folha Registros.
- Trocar as chaves `VAPID_*` desliga os avisos de todos os aparelhos.

## Testes

`DATABASE_URL_TESTE=postgres://.../cofrinho_teste npm test`

Os testes de banco **apagam tudo** no banco indicado e só rodam se o nome dele terminar em `_teste`. Sem a variável, são pulados.

## Onde fica cada coisa

- `src/lib/regras.ts`: montagem da cartela, placar e campeões
- `src/lib/contas.ts`, `cartelas.ts`, `dinheiro.ts` e `avisos.ts`: acesso ao banco e envio dos avisos
- `src/app/acoes.ts`: tudo que grava dados
- `sql/`: tabelas
