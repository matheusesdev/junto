<p align="center"><img src="docs/imagens/capa.jpg" alt="Juntô: juntar dinheiro virou disputa. O placar do mês, a tela inicial e um troféu de ouro" width="100%"></p>

# Juntô

**Idealizado por Louise e criado por [Matheus](https://github.com/matheusesdev).**

Todo casal já combinou de juntar dinheiro. Difícil é continuar. Então a gente transformou em disputa.

Cada pessoa tem uma cartela de ovinhos de R$ 5 a R$ 100. Guardou o valor, tocou no ovinho: ele choca, o passarinho voa para o pote dos dois já na cor de quem guardou, conta para a meta do casal e vale na disputa do mês.

O Juntô só registra valores. Ele não se conecta a banco nem movimenta dinheiro.

**Next.js 16 · React 19 · TypeScript · Postgres · Three.js · 219 testes automáticos**

[![Trecho do vídeo de apresentação](docs/video/junto.gif)](docs/video/junto.mp4)

[Ver o vídeo completo, com som (2 min 43 s)](docs/video/junto.mp4)

> Os valores e as fotos das imagens são inventados.

## Conteúdo

- [A marca](#a-marca)
- [As ideias por trás](#as-ideias-por-trás)
- [Funcionalidades](#funcionalidades)
- [Como funciona por dentro](#como-funciona-por-dentro)
- [Como rodar](#como-rodar)
- [Testes](#testes)
- [Segurança e privacidade](#segurança-e-privacidade)
- [Créditos](#créditos)

## A marca

![O pote, que é o "u" da palavra, ao lado da logo inteira](docs/imagens/marca.jpg)

O "u" de Juntô é o pote, com uma bolinha de cada pessoa dentro. Sozinho, ele é o ícone do aplicativo. O desenho fica em `src/lib/marca.ts` e aparece no site, no PDF e na imagem da retrospectiva.

Quem manda o link do Juntô no WhatsApp ou no Instagram vê um cartão com a marca e a frase "Juntar dinheiro virou disputa". O link de convite tem o seu próprio texto, sem o nome de ninguém.

![O cartão que aparece ao mandar o link](public/cartao-2.jpg)

## As ideias por trás

- **Competir sem ser injusto.** As disputas de dinheiro comparam quanto cada um andou na própria parte, não os reais. Quem guarda R$ 100 de uma parte de R$ 1.000 empata com quem guarda R$ 500 de uma de R$ 5.000.
- **Rivais na cartela, parceiros no pote.** O placar é de cada um, mas o pote, a meta do casal e o caminho até ela são dos dois.
- **Meio a meio é só uma opção.** O casal pode dividir a meta em 30/70 ou do jeito que fizer sentido, e a divisão só muda se os dois aceitarem.
- **O número da tela tem que bater com o dinheiro de verdade.** Dá para conferir o saldo, anotar o que rendeu e registrar retiradas, sem mexer no placar.
- **Guardar precisa ter graça.** O gesto principal é um toque, e ele tem resposta: o passarinho voa, o pote enche, o troféu se ergue.

## Funcionalidades

### Página de apresentação

Quem abre o Juntô sem ter entrado vê o que ele é antes de criar a conta:

- **Celular na mão:** a abertura mostra uma mão segurando o Juntô contra a luz, com o nome enorme atrás. O celular funciona: a pessoa toca nos ovinhos, eles chocam e caem no mesmo pote em 3D do aplicativo, enquanto um par de mentira responde. Nada é salvo.
- **Aparelhos em 3D:** ao rolar, um celular gira, mergulha na cartela, no pote, nas provocações e no ranking, e dá a volta, com um troféu dourado e papel picado atrás. Depois um notebook se abre, e os dois se juntam a um tablet. Todos mostram telas de verdade e podem ser girados com o dedo ou o mouse.
- **O placar justo, na prática:** duas réguas mostram por que quem ganha menos também vence.
- **Vídeo de 36 segundos**, que só é baixado depois do toque.
- **O dinheiro fica na conta de vocês:** uma demonstração mostra o banco de um lado, o Juntô do outro e o fio solto no meio. Guardar e anotar são dois gestos, feitos à mão, e quem visita pode repetir.
- **Como começar e as dúvidas mais comuns.**

É a única página que o Google pode mostrar. Ela também abre em `/conheca`, para quem já tem conta.

### Primeiro acesso

- **Boas-vindas:** o mascote cumprimenta a pessoa e o par pelo nome.
- **Meta logo no começo:** o passeio leva quem chega primeiro a criar a meta do casal, campo por campo, e a montar a cartela. O par encontra tudo pronto e responde à divisão.
- **Treino:** a pessoa marca bolinhas de mentira para entender a lógica, sem salvar nada.
- **Volta completa:** pote, meta pessoal, Nós dois, avisos, ranking e troféus. Dá para pular depois da cartela e rever pelo botão **?** em Metas.

### Menu e botões

- O menu encolhe quando a página desce e volta inteiro quando ela sobe. Encolhido, ficam só os ícones, com a mesma área de toque.
- Cada ícone tem a própria animação ao chegar na aba: os quadros montam, o casal se aproxima, as espadas se cruzam, a taça sobe.
- Arrastar o dedo para o lado troca de tela, na ordem do menu. A página acompanha o dedo e volta se a pessoa desistir.
- Todo botão que salva responde: gira enquanto envia, pulsa com um ✓ quando o servidor confirma e treme quando não deu certo. O que some da tela, como um convite cancelado, vira um aviso curto.

### Guardar

![A tela inicial, a cartela de ovinhos com a parte da semana e a janela de dinheiro extra](docs/imagens/guardar.jpg)

- **Cartela de bolinhas:** ela já nasce do tamanho da parte da pessoa na meta do casal, sem perguntar outro valor (só quem ainda não tem meta, ou já completou a parte, escolhe). O site monta a cartela com valores de R$ 5, 10, 20, 50 e 100. Um toque marca, outro desfaz.
- **A cartela é um ninho:** cada valor é um ovo. Guardou, nasce um filhote do mascote com o valor na barriga, e os filhotes piscam cada um no seu tempo.
- **A cor de cada um:** sete cores, mais a padrão, pintam os passarinhos da pessoa no pote e o sistema inteiro para ela, com uma versão para o tema claro e outra para o escuro.
- **Pote em 3D:** cada marcação vira um passarinho com peso e colisão, na cor de quem guardou e com o valor na barriga. O que o dinheiro rendeu entra como bolinha dourada. Dá para ampliar o pote e inclinar arrastando o dedo.
- **Dinheiro extra:** entrou o 13º ou uma venda? A pessoa digita o valor e o site escolhe as bolinhas que somam exatamente aquilo.
- **Quase em tempo real:** quando uma pessoa marca, a tela da outra se atualiza em poucos segundos.

### Meta do casal, divisão e meta pessoal

![A meta com foto e prazo, o caminho com fotos e a janela da parte da semana](docs/imagens/objetivo.jpg)

- **Meta do casal:** nome, valor, foto e data. O site calcula quanto guardar por semana e diz se os dois estão adiantados ou atrasados.
- **Divisão:** de 10/90 a 90/10, com os reais de cada um na tela. Um propõe, o outro aceita ou mantém como está.
- **Minha meta:** uma meta só da pessoa, com cartela própria e outra cor. O par não vê, e ela não entra no pote, no ranking nem nos troféus.
- **Quanto guardar:** com uma data na meta, o Juntô diz quanto cabe a cada um por semana, conforme a divisão, e um botão marca tudo de uma vez. Guardar menos ou mais ajusta as semanas seguintes.
- **Caminho até lá:** em 25, 50, 75 e 100% o casal registra uma foto e uma frase. No fim, vira um álbum.
- **Bilhetes lacrados:** uma pessoa escreve para a outra uma mensagem que só abre quando os dois chegam àquele ponto.

### Disputa

![O placar do mês, as quatro disputas e a janela de provocação](docs/imagens/disputa.jpg)

- **Quatro disputas por mês,** uma por ponto: maior parte da meta, mais dias guardando, mais semanas seguidas e maior parte da meta num só dia.
- **Aposta do mês:** quem perder paga o combinado.
- **Provocações:** frases prontas ou escritas na hora. A notificação avisa que chegou uma, mas nunca mostra o texto.

### Troféus, desafios e mês em dupla

![Um troféu de ouro sendo comemorado, a estante de troféus e o mês em dupla](docs/imagens/trofeus.jpg)

- **31 troféus** de bronze, prata e ouro. Cada conquista tem uma cerimônia em 3D em que a pessoa segura o dedo na tela para erguer a taça.
- **Desafio da semana:** uma tarefa nova toda segunda-feira, para os dois juntos.
- **Mês em dupla:** o casal pode trocar a disputa por uma meta comum durante um mês.

### Dinheiro de verdade

![O dinheiro de verdade, a conferência do saldo e o cartão Para hoje com o desafio da semana](docs/imagens/dinheiro.jpg)

- **Conferência:** compara o saldo contado com o que deveria haver no pote.
- **Rendimento e retiradas:** entram na conta do pote e da meta, e nunca alteram o placar.
- **Para hoje:** um cartão reúne o que merece atenção, do desafio ao bilhete que acabou de liberar.

### Retrospectiva

![Quatro histórias da retrospectiva: abertura, total guardado, mês mais forte e troféus](docs/imagens/retrospectiva.jpg)

O ano do casal contado em histórias de tela cheia, a partir de 15 de dezembro. No fim, uma imagem pronta para compartilhar, com a opção de esconder os valores.

### Relatórios e cópias

![A primeira página do PDF e o painel da planilha](docs/imagens/relatorios.jpg)

- **PDF** com resumo, gráficos, placares, troféus e todos os registros.
- **Planilha do Excel** com um painel de gráficos e fórmulas que somam a folha de registros.
- **Cópia de segurança diária** automática, com um script para devolver tudo a um banco vazio, e uma só do casal para baixar quando quiser.

### Contar um problema

- Em **Nós dois, Sua conta**, a pessoa conta o que quebrou, o que está estranho ou uma ideia, e pode juntar até 4 prints e, dentro da conta, um vídeo curto. Chega ao painel do dono e ao e-mail do Juntô, e a resposta vai para o e-mail da pessoa.
- Também dá para contar de fora da conta (na entrada, no cadastro e na espera do código) e pela tela de erro, que já leva o código do erro.
- Junto vão o nome da pessoa, a tela e o tipo do aparelho. Valores, só se ela escrever ou se aparecerem nos prints ou no vídeo.

### Painel do dono

- Em `/painel`, só para quem cuida do Juntô: caixa de entrada com os problemas e as ideias, resposta por e-mail, quem está usando agora, contas novas, uso por dia e a saúde do sistema.
- Tocando numa pessoa, dá para mandar ajuda para entrar, convidar o par em nome dela (o par ainda precisa aceitar) e excluir a pessoa ou o casal inteiro, com um motivo que vai por e-mail.
- Se um e-mail do Juntô não sai, a Saúde mostra e o celular de quem cuida recebe um aviso.
- **Avaliações:** nota média, do que mais gostam e o que precisa melhorar. O Juntô pergunta depois de uma semana de uso, e quem preferir pode avaliar em **Nós dois, Sua conta**.
- Restrito às contas marcadas à mão no banco. Criar uma conta nunca dá acesso, e a entrada do painel não oferece cadastro. Quem já estava dentro do Juntô confirma a senha; quem entra direto pelo painel digita uma vez só.
- Não mostra valores, metas, bilhetes nem fotos dos casais.
- **Sair do painel** fecha o painel naquele aparelho e volta ao Juntô, sem sair da conta.

### No escuro e no computador

![A tela de entrada, uma foto do álbum e duas telas no tema escuro](docs/imagens/tema.jpg)

![A tela inicial no computador e no celular](docs/imagens/computador.jpg)

No celular, o Juntô é um aplicativo. No computador, o mesmo endereço abre como um site: menu no alto, a meta em destaque ao lado do pote, a disputa do mês e os últimos registros à vista, gráfico mês a mês, tabela de registros com filtro e, em Nós dois, um menu que mostra como está cada parte e abre uma por vez.

Pode ser instalado na tela de início e envia lembretes no dia e na hora que cada um escolher. Quem pede menos movimento no aparelho recebe uma versão quase parada, só com trocas de cor e opacidade.

## Como funciona por dentro

```mermaid
flowchart LR
  A["Celular ou computador"] -->|"páginas e ações"| B["Next.js"]
  B --> C[("Postgres")]
  A -->|"consulta /novidades a cada 4 s"| B
  D["Agendador, de hora em hora"] -->|"/lembretes"| B
  B -->|Web Push| A
  B -->|cópia diária| E[("Armazenamento privado")]
```

| Parte | Escolha | Por quê |
| --- | --- | --- |
| Telas e servidor | Next.js, React, TypeScript | As telas são montadas no servidor e as gravações usam Server Actions, sem uma API separada |
| Dados | Postgres com SQL direto (`pg`) | As regras que não podem falhar ficam no banco, em restrições e transações |
| 3D | Three.js e física própria | O pote carrega depois da página e para de desenhar quando os passarinhos param |
| Movimento | Framer Motion e animações do navegador | Respondem ao toque e respeitam a preferência por menos movimento |
| Avisos | Web Push | Chegam sem aplicativo de loja |
| Relatórios | React PDF e gerador próprio de `.xlsx` | PDF e planilha usam os mesmos números |

Três decisões que guiam o código:

1. **As bolinhas são a fonte de tudo.** Placar, troféus, desafios, ritmo e retrospectiva são calculados delas. Desmarcar uma corrige o resto sozinho.
2. **As contas são funções puras,** separadas do banco e das telas. Por isso são fáceis de testar.
3. **O segredo não sai do servidor.** O texto de um bilhete lacrado só é enviado depois que o casal chega ao ponto.

```text
src/app/          páginas, ações e rotas
src/componentes/  telas, pote, troféus e retrospectiva
src/lib/          regras, contas e acesso ao banco
src/pdf/          relatório em PDF
sql/              tabelas, em ordem
testes/           testes das regras e do banco
scripts/          migração, ícones e restauração de cópias
docs/             notas técnicas, imagens e vídeo
```

As decisões de cada parte estão nas [notas técnicas](docs/tecnico.md).

## Como rodar

Você precisa do Node 22 e de um banco Postgres.

```bash
npm install
```

```bash
cp .env.example .env.local
```

Preencha o `.env.local`:

| Variável | Para quê | Obrigatória |
| --- | --- | --- |
| `DATABASE_URL` | Endereço do Postgres. No Supabase, o do *transaction pooler* (porta 6543) | Sim |
| `EMAIL_USUARIO` e `EMAIL_SENHA` | Conta do Gmail que manda os códigos e a [senha de app](https://myaccount.google.com/apppasswords) dela | Para criar conta e recuperar a senha |
| `CADASTRO_ABERTO` | `sim` abre o cadastro para todos. Sem ela, só entra quem recebe um convite do par | Não |
| `VAPID_PUBLICA` e `VAPID_PRIVADA` | Avisos no celular | Não |
| `CRON_SECRET` | Protege a chamada de hora em hora | Para os lembretes, a cópia diária e o sinal de vida do banco |
| `BLOB_READ_WRITE_TOKEN` | Cópia diária no Vercel Blob | Não |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | Uma chave fixa (`openssl rand -base64 32`) para as páginas já abertas continuarem funcionando depois de cada publicação. Vale na hora de montar o site | Só no site publicado |

Crie as tabelas, com o mesmo endereço do banco:

```bash
DATABASE_URL="postgres://..." npm run migrar
```

```bash
npm run dev
```

Abra `http://localhost:3000/criar-conta` e crie a sua conta (com `CADASTRO_ABERTO=sim`). Coloque ali mesmo o e-mail do seu par, ou convide depois em Nós dois.

Para testar sem um Gmail, `EMAIL_SERVIDOR=smtp://127.0.0.1:2525` aponta para um servidor de e-mail local.

Para publicar uma cópia sua, troque também o `SITE` em `src/lib/marca.ts`. Ele vai nos avisos do celular e no link dos convites.

## Testes

```bash
DATABASE_URL_TESTE="postgres://.../cofrinho_teste" npm test
```

São 229 testes: página de apresentação, palco em 3D, cadastro, convites, divisão da meta, meta pessoal, passeio guiado, cores, deslize entre telas, termos, contar um problema, painel do dono, avaliação, apagar a conta, montagem da cartela, placar, ritmo, parte da semana, troféus, desafios, dinheiro extra, física do pote, relatórios, retrospectiva, filtro dos registros e banco.

Os testes de banco **apagam tudo** no banco indicado. Por segurança, só rodam se o nome dele terminar em `_teste`. Sem a variável, são pulados.

## Segurança e privacidade

- Cada casal só vê o que é seu. O casal vem da sessão, nunca do navegador, e os testes mantêm um casal vizinho no banco para provar que nada dele aparece nem muda.
- Um casal tem no máximo duas pessoas, e é o banco que garante. O par entra por um convite, por e-mail ou link, que vale 7 dias e serve uma vez.
- O e-mail do convite leva um segredo que quem convidou nunca vê. Só quem abre a mensagem cria a conta daquele endereço sem digitar um código.
- A meta pessoal fica em tabelas separadas e não aparece para o par em nenhuma tela, aviso, relatório ou cópia.
- A conta só nasce depois que a pessoa digita o código enviado ao e-mail dela. O código tem 6 números, vale 10 minutos e é bloqueado com 5 erros.
- A entrada, o cadastro e a recuperação de senha não revelam se um e-mail já tem conta. Quem fica sabendo é só o dono do e-mail.
- Cada pessoa pode baixar os próprios dados e apagar a conta sozinha, em Nós dois. As regras estão nos Termos de uso (`/termos`) e na Política de privacidade (`/privacidade`).
- Senhas fáceis de adivinhar são recusadas. Trocar a senha fecha a conta em todos os aparelhos.
- Trocar o e-mail ou a senha pede a senha atual. A troca de e-mail avisa o endereço antigo, e a de senha avisa o da conta.
- As senhas são guardadas com `scrypt` e sal próprio. As sessões ficam no banco só como resumo criptográfico.
- Tentativas seguidas de senha errada bloqueiam a entrada por 5 minutos.
- As notificações de provocação não trazem o texto.
- As tabelas ficam fechadas para a porta pública de dados do Supabase (RLS ligado, sem permissões).
- A cópia de segurança do sistema não sai pelo site e separa as senhas embaralhadas e os bilhetes fechados num arquivo à parte.

## Créditos

- Ideia: Louise. Desenvolvimento: [Matheus](https://github.com/matheusesdev), com o Claude Code
- Estilo visual a partir da skill [estilo-mongarde](https://github.com/xCONEx/estilo-mongarde), inspirada no trabalho de Matheus Mongarde (MIT)
- Componentes [EasyUI](https://github.com/Surajmaurya1/easyui), de Suraj Maurya (MIT)
- [Three.js](https://threejs.org) (MIT)
- Foto da mão na página de apresentação: "Hand holding", de Samson Vowles, no [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Hand_holding_(Unsplash).jpg) (CC0, domínio público), recortada e com a luz refeita
- Fonte [Inter](https://rsms.me/inter/), no painel do dono (SIL Open Font License)
- Vídeo feito em [Remotion](https://www.remotion.dev) com a skill [Cinetic](https://github.com/Leonxlnx/cinetic). Música: "Be Happy", de Michael Ramir C., e efeitos do [Mixkit](https://mixkit.co/license/) e da [Kenney](https://opengameart.org/content/interface-sounds)

Os textos das licenças estão em [`licencas/`](licencas/).
