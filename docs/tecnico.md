# Notas técnicas

O porquê e o onde de cada parte. Para rodar o projeto, veja o [README](../README.md).

## Visual e regras

- Estilo Carteira da skill [estilo-mongarde](https://github.com/xCONEx/estilo-mongarde), inspirado no trabalho de Matheus Mongarde (MIT). CSS original em `src/app/carteira.css`; ajustes daqui em `src/app/estilo.css`.
- Componentes [EasyUI](https://github.com/Surajmaurya1/easyui), de Suraj Maurya (MIT), em `src/componentes/easyui/`, com textos em português.
- Pote 3D em three.js (MIT): física em `src/lib/fisica.ts`, cena em `src/componentes/pote/`. Carrega depois da página, para de desenhar quando os passarinhos param e some se o aparelho não tiver WebGL. O filhote é um desenho só, em `src/lib/passarinho.ts`: a carinha vira a pele das esferas do pote, e o corpo inteiro aparece no voo da cartela e na imagem da retrospectiva. No código e no banco, a unidade continua se chamando bolinha.
- Troféus: as 31 regras ficam em `src/lib/trofeus.ts` e são calculadas das bolinhas; a tabela `trofeus` guarda só o que já foi comemorado. A taça 3D, a cerimônia e os sons (feitos na hora, sem arquivo) estão em `src/componentes/trofeu/`. Desmarcar devolve o troféu que deixou de valer.
- Pote e retiradas: o que há no pote é a soma das bolinhas menos as retiradas (`src/lib/pote.ts`). Retirar não desmarca bolinhas nem mexe em ranking e troféus. Gasto no próprio objetivo não baixa a barra dele; em outra coisa, baixa. A conferência compara o contado com o saldo daquela hora.
- Desafio da semana: `src/lib/desafios.ts`, um por semana em ordem fixa, calculado das bolinhas dos dois. O banco guarda só até qual semana cada um já comemorou.
- Placar: as disputas de dinheiro comparam a parte da meta de cada um, não os reais (`calcularPlacar`). Duas casas decimais, as mesmas que aparecem na tela.
- Caminho do objetivo: uma foto e uma frase em 25, 50, 75 e 100% (tabela `marcos`). `base` diz de qual objetivo é cada foto; as dos anteriores viram álbuns só de leitura.
- Retrospectiva: calculada das bolinhas em `src/lib/retrospectiva.ts`, abre em 15 de dezembro. A imagem final é desenhada no próprio aparelho (`src/componentes/retrospectiva/cartaz.ts`).
- Movimento guiado pelas skills de motion da LottieFiles, de Emil Kowalski e do Impeccable. Quem pede menos movimento no aparelho recebe só trocas de cor e opacidade.
- Cartão do link: `cartao()` em `src/lib/marca.ts` e a imagem `public/cartao-2.jpg` (1200 × 630). O que importa fica nos 630 px do meio, porque o WhatsApp às vezes corta em quadrado. Uma página com cartão próprio precisa chamar `cartao()`: o Next troca o cartão do site inteiro, não campo a campo. Ao trocar a imagem, mude o nome do arquivo, porque os aplicativos guardam a antiga.
- Licenças em `licencas/`.

### Resposta dos botões

- `useEnvio()` envia a ação e devolve `fase` (`indo`, `ok`, `erro`), que vai para o `PressButton`. O `ok` só aparece depois que a ação volta do servidor sem erro.
- `enviar(acao)` espera 0,9 s com o botão em `ok` antes de devolver `true`, para a janela fechar depois do pulso. `enviar(acao, "texto")` não espera: mostra o texto em `Confirmacao`, para quando o botão some junto com o que mudou. `enviar(acao, null)` não mostra nada, para quando a próxima tela já é a resposta.
- Durante essa espera os dados da página já são os novos. Uma janela que depende de uma lista guarda a lista de quando abriu (`EmDupla`, `Bilhete`, `Caminho`).
- Um componente que muda de `key` ao salvar perde o pulso, porque o botão é outro.
- `Formulario` faz o mesmo com `feito` e `pronto`. Sem internet, ele mostra a mensagem no próprio formulário (`semInternet`).
- No passeio guiado os avisos curtos não aparecem: o próximo passo é a resposta.

### Menu e deslize

- `useCurto` (`Navegacao.tsx`) põe `is-curto` no menu ao descer mais de 10 px, abaixo dos primeiros 40. O CSS só usa a classe até 860 px de largura.
- `useDeslizar` escuta o toque na página; `src/lib/telas.ts` diz qual é a tela vizinha e quando o gesto valeu. Ficam de fora: 24 px de cada borda (gesto do celular), campos, o pote, o menu, janelas, listas que rolam para o lado, texto selecionado, tela ampliada e o passeio.
- `touch-action: pan-y pinch-zoom` em `.cf-app` deixa a rolagem com o navegador e o dedo para o lado com o Juntô.

## Tempo real e avisos

- Com o site aberto, `/novidades` é consultado a cada 4 s (15 s para quem está sem par ou há mais de 30 segundos sem tocar) e a tela só é refeita se algo mudou. Para com a tela escondida ou após 5 minutos sem toque. A conta fica em `versao_do_casal` (`sql/018_versao.sql`), em plpgsql para o banco planejar uma vez só por conexão: dado novo que apareça na tela dos dois entra lá.
- As leituras que a moldura e a página pedem na mesma tela usam `cache` do React: cada uma vai ao banco uma vez só. O resultado é compartilhado, então quem recebe não pode mudar a lista.
- Avisos no celular usam Web Push (`src/lib/avisos.ts`, `public/sw.js`). Saem 8 s depois da última marcação, juntando toques seguidos. No iPhone, só com o site na tela de início.
- Lembretes: a Vercel chama `/lembretes` de hora em hora, das 8h às 22h de São Paulo (`vercel.json`), com o `CRON_SECRET`. Repetir a chamada não repete o aviso.
- A notificação de uma provocação nunca traz a frase; ela só aparece dentro do Juntô.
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
- Casais: cada pessoa (`usuarios`) tem `casal_id` e `lado` (1 ou 2). O lado é o que as telas, o placar e os relatórios usam para cor e ordem; o `id` é da pessoa no sistema inteiro. Não troque um pelo outro: nos testes eles são diferentes de propósito.
- Toda consulta do que é dos dois recebe o casal e filtra por `casal_id = $1` ou pelas pessoas dele (`DO_CASAL`, em `src/lib/banco.ts`). O casal vem sempre da sessão, nunca do navegador. O que muda o pote ou o objetivo passa antes por `travarCasal`, que só segura aquele casal.
- Tabela ou função nova? Coloque um exemplo dela no casal vizinho de `testes/jogo.test.ts`. Depois de cada teste, ele confere que nada do vizinho mudou.
- Dinheiro extra: `escolherBolinhas` (`src/lib/extra.ts`) acha as bolinhas em aberto que somam o valor, com o menor número delas; `definirMarcas` marca todas ou nenhuma.
- Rendimento: tabela `rendimentos`. Entra no pote e no objetivo, nunca no placar. Só a sobra da última conferência pode ser anotada. `movimentos` (`src/lib/pote.ts`) junta rendimentos e retiradas.
- Bilhetes: `src/lib/bilhetes.ts`. O texto de um bilhete lacrado não sai do banco para quem vai receber; quem decide se já chegaram ao ponto é o SQL.
- Mês em dupla: tabela `meses_em_dupla`, contas em `src/lib/duplas.ts`. O mês corrente só muda até o dia 5. Mês em dupla não tem campeão nem aposta e não quebra uma sequência de vitórias.
- Cópia de segurança: uma vez por dia, na carona de `/lembretes`, `src/lib/copias.ts` guarda no Vercel Blob privado (`BLOB_READ_WRITE_TOKEN`) um zip com os dados de todos os casais, e à parte um `-lacrado.json` com senhas embaralhadas, bilhetes e provocações ainda fechados. Nenhuma passa de 30 dias (`DIAS`), o prazo que a Política de privacidade promete; `/lembretes` apaga as velhas mesmo sem cópia nova. Ela é só para recuperar o sistema e não sai pelo site: `/copia/completa` monta na hora uma cópia só do próprio casal, com a planilha e sem o lacrado. As fotos ficam em `copias/fotos/`, com o md5 no nome, e cada uma sobe uma vez só (`copias_fotos` anota quais já estão lá e a última cópia que usou cada uma); saem 30 dias depois dessa última cópia. Cada foto nova gasta uma das 2.000 operações avançadas por mês do Blob gratuito. Tabela nova? Inclua em `TABELAS`, em `SO_DO_CASAL` e em `scripts/restaurar.mjs`.
- Conexão: `src/lib/conexao.mjs` serve ao site e aos scripts. Se o endereço for do Supabase, confere o certificado dele. O pooler em modo transação não guarda estado entre consultas: nada de `listen`, travas de sessão ou consultas com nome.
- Sinal de vida: a Vercel chama `/acordar` a cada 4 horas, com o `CRON_SECRET`, e ele grava a hora em `sinal_de_vida`. O plano gratuito do Supabase pausa projetos com pouca atividade em 7 dias.
- Cadastro: `src/lib/cadastro.ts`. Os dados esperam em `confirmacoes` até a pessoa digitar o código; só então a conta é criada. O navegador guarda um token no cookie `pedido`, e o resumo do código depende dele: ler o banco não basta para descobrir os 6 números. `serve = false` marca os pedidos que não podem dar certo (e-mail que já tem conta, ou que não tem nenhuma na recuperação), com a mesma tela dos outros. `envios` limita a 5 códigos por endereço por hora e 450 no total por dia.
- Regras do cadastro: `src/lib/validar.ts`, usado na tela e de novo no servidor.
- E-mails: `src/lib/email.ts`, pelo Gmail (até 500 por dia). Para trocar de serviço, basta mudar esse arquivo. O limite de envios fica em `src/lib/envios.ts`. Param em 350 por dia; os últimos 100, até 450, são só para a senha nova.
- Convites: `src/lib/convites.ts`, um por casal. Quem já tinha conta e estava sozinho entra levando cartelas e dinheiro; objetivo, fotos, apostas e bilhetes do casal antigo são apagados, com aviso antes.
- Convite por e-mail: `convidarPorEmail` grava o endereço e só o resumo de uma prova, que vai no link da mensagem (`/convite/TOKEN?c=PROVA`). `aceitarPeloEmail` cria a conta com o e-mail do convite, nunca com o que vier da tela. Sem a prova, o mesmo link leva ao cadastro comum, com código. No cadastro, o e-mail do par espera em `confirmacoes` e o convite só sai depois do código. Limites: 5 por casal por hora, mais os de `src/lib/envios.ts`.
- Divisão da meta: `src/lib/divisao.ts` (banco) e `src/lib/partes.ts` (contas). `objetivo.parte1` é a porcentagem do lado 1; `proposta` e `proposta_de` guardam o pedido à espera de resposta. Sozinho, vale na hora; quando o par entra, uma divisão diferente de 50 vira proposta. Se um sai, volta a 50.
- Régua do ranking: `bolinhas.regua` é a parte da pessoa quando ela marcou. Mudou a divisão ou o valor? `acertarRegua` corrige o mês corrente dos dois; os encerrados ficam como estavam, para não trocar campeões. Vazia, vale o valor da cartela.
- Passeio guiado: `src/lib/roteiro.ts` (os passos e os textos, sem tela) e `src/componentes/Passeio.tsx`. `usuarios.passeio_em` vazio abre o passeio; contas anteriores à coluna nascem preenchidas. O alvo de cada passo é um `data-passo` ou um id: se mudar um deles, mude no roteiro. Alvo que não existe é pulado depois de 6 segundos.
- Lugar do guia: `src/lib/lugar.ts` (a conta, com testes) e `src/componentes/useLugar.ts`, que mede a tela a cada quadro e põe a luz e o balão. O balão fica sempre embaixo da luz e nunca encosta nela. Alvo alto: o balão vira uma tira compacta; se ainda assim não couber, a luz mostra a parte que cabe e a pessoa pode arrastar. Não guarde posições medidas: barra do navegador, teclado e fotos mudam tudo depois. Nunca peça rolagem além do começo ou do fim da página: no Safari do iPhone, `scrollY` passa a mentir e a luz sai do alvo. No computador isso não aparece.
- Durante o passeio, `data-passeio` no `<html>` segura mascote, surpresas e troféus (`ocupado.ts`).
- Teclado no passeio: `useLugar` mede a parte visível pelo `visualViewport` e marca `data-digitando` no `<html>`.
- Toques no passeio: enquanto `.cf-guia` existe, só respondem o balão e, nos passos com `mexe`, o destaque (`data-alvo`).
- `justo: true` num passo deixa o destaque do tamanho exato do alvo. Use quando o vizinho encosta nele.
- Cores: `src/lib/cores.ts`. `usuarios.cor` guarda só o nome; vazio é o padrão. `estiloDasCores` gera um `<style>` no layout com `--cor1` e `--cor2` (cada pessoa) e, para quem olha, o acento e os fundos. Pinte coisas de uma pessoa com `--pessoa`, dentro de `.p1` ou `.p2`, e o resto com `--ct-acento`. Cor nova entra na lista `CORES`; `testes/cores.test.ts` cobra o contraste nos dois temas.
- Os dois do casal não podem ter a mesma cor (índice `usuarios_cor_do_casal`).
- Meta pessoal: `src/lib/pessoal.ts`, em `metas_pessoais` e `bolinhas_pessoais`. Tabelas separadas de propósito: nenhuma consulta do casal as alcança. Entra em "Baixar meus dados" e na cópia do sistema, e fica fora de `/copia/completa` e de `/novidades`.
- Nas telas, "meta do casal" é a tabela `objetivo`; no código o nome antigo continua.
- `confirmacoes`, `envios` e `convites` não vão para a cópia de segurança: vencem em dias.
- Contas de antes do e-mail continuam entrando com o usuário (`login`) e podem usar o código de recuperação até cadastrar um e-mail.
- Abertura: `CADASTRO_ABERTO=sim` mostra "Criar conta" e deixa qualquer pessoa entrar. Sem isso, só quem tem convite.
- Termos e privacidade: `src/app/termos` e `src/app/privacidade`, com responsável, contato e versão em `src/lib/termos.ts`. O e-mail de contato é o `EMAIL_USUARIO`. Mudou algo importante? Troque `VERSAO` e `VERSAO_ESCRITA` e conte a mudança em `MUDANCAS`: todos aceitam de novo ao abrir (`Aceite.tsx`), por isso junte várias mudanças numa versão só. Quem já tinha aceitado vê só o que mudou, sem as caixas. Guardou um dado novo, trocou de fornecedor ou de prazo? Atualize a política na mesma PR.
- Conta: `src/lib/conta.ts` tem o aceite, a troca de nome, `/meus-dados` (só o que é da própria pessoa) e apagar a conta. Tabela nova com dado de pessoa precisa entrar nos dois últimos. Quando um dos dois sai, `acertarBase` encolhe o que já foi gasto em objetivos anteriores na proporção do que ficou.
- Restaurar uma cópia traz de volta quem apagou a conta depois dela. Apague de novo antes de reabrir: a lista está nos e-mails "Sua conta do Juntô foi apagada", nos enviados do Gmail.
- Gmail do Juntô: a política promete mensagens por até 12 meses. A cada 6 meses, busque `older_than:6m` e apague, inclusive dos enviados e da lixeira.
- Contar um problema: `/problema`, `src/lib/relato.ts` e `src/componentes/ContarProblema.tsx`. Vira um e-mail para `EMAIL_USUARIO`, com `Reply-To` da pessoa, e uma linha em `mensagens`, que o painel do dono mostra. Basta um dos dois dar certo. A página abre mesmo com o banco fora do ar, mas não envia (sem banco não há limite de envios) e mostra o e-mail de contato. `?tela=` leva só o começo do endereço, porque o de um convite traz o segredo dele, e `?erro=` é o `digest` do Next, que aparece igual nos registros da Vercel. Limites: 6 por rede e 5 por pessoa a cada hora, dentro dos 450 por dia.
- Anexos do relato: os prints vão na própria ação (até 4, `bodySizeLimit` de 4 MB). O vídeo (até 15 MB, 5 por hora) não cabe: `prepararVideo` dá uma chave de 10 minutos que só serve para um arquivo, o navegador sobe direto para o Blob privado em `relatos/`, `contarProblema` anexa no e-mail, põe uma cópia em `mensagens/` para o painel (30 dias, até 20 vídeos) e apaga o original. O que sobrar vence sozinho (`ttlDays`). Vídeo só com conta, porque o espaço do Blob é o mesmo das cópias de segurança. 15 MB é o que cabe nos 25 do Gmail.
- Página de apresentação: `/conheca` (`src/app/conheca`, peças em `src/componentes/conheca`). Quem não tem o cookie `sessao` a vê no endereço principal, por uma regra `beforeFiles` em `next.config.ts`; o nome do cookie se repete lá e em `sessao.ts`, e um teste confere. Com um cookie vencido, `/` continua levando para `/entrar`. É estática, não consulta o banco e é a única com `index: true` (`robots.ts` não barra nada, porque o Google precisa abrir as outras para ler o `noindex`). Quem abre pelo ícone instalado vai direto para `/entrar`. O treino usa a cena do pote de verdade; as contas dele ficam em `src/lib/treino.ts`. Os prints (`tela-*.webp`) e o vídeo ficam em `public/conheca` e precisam ser refeitos quando as telas mudarem.
- Topo da apresentação: `Topo.tsx` some na descida, volta na subida e troca de cor conforme a parte que está embaixo.
- "O dinheiro fica na conta de vocês": `Anota.tsx`. Uma mão mostra uma vez os dois gestos (guardar no banco, tocar no ovinho); depois a pessoa pode fazer. Com menos movimento, já aparece pronto.
- Abertura da apresentação: `mao.webp` fica atrás do aparelho e `dedos.webp` na frente dele, recortadas da mesma foto com as mesmas medidas (1240 × 1400, celular com 578 pontos de largura a partir de 172). O aparelho é HTML, por isso o treino funciona dentro dele. `Abertura.tsx` só escreve `--x`, `--y` (mouse) e `--r` (rolagem); o resto é CSS.
- Palco em 3D: `src/lib/palco.ts` é o roteiro (onde cada aparelho está em cada cena, deitado e em pé, a tela mostrada e a cor do fundo), só com contas e testado. `src/componentes/conheca/palco.ts` desenha com three.js, sem modelo baixado: os aparelhos são feitos de chapas arredondadas. Carrega quando está perto de aparecer e para de desenhar quando sai da janela. O texto das cenas mora na parte parada (`.cv-palco-fixo`) e anda só pelo `--p`, já suavizado: se rolasse junto com a página, os dois movimentos brigariam e ele pularia. A taça da cena do vencedor é a mesma da cerimônia dos troféus (`src/componentes/trofeu/taca.ts`). Sem WebGL, cada cena mostra o seu print; com menos movimento, os aparelhos mudam de lugar sem animação.
- Painel do dono: `/painel`, com visual próprio em `src/app/painel/painel.css` (cinza e azul, sempre claro; do Juntô vem só a logo). Abre para quem tem `usuarios.dono`, marcado à mão no banco: `update usuarios set dono = true where id = …`. Em outra conta, aparece um aviso com o botão para trocar (`OutraConta`), sem carregar nenhum número; sem conta aberta, vai para `/entrar?ir=painel` e volta. Nenhum código do site marca `dono`, e um teste reclama se passar a marcar. A entrada pelo painel não mostra "Criar conta". Pede a senha de novo e vale 12 horas naquela sessão (`sessoes.painel_ate`). O layout não protege nada: cada página chama `painelAberto()`, cada ação `exigirPainel()` e cada rota de arquivo confere `donoDaSessao`.
- Cuidar de alguém: `/painel/pessoas/[id]` (`Cuidar.tsx`). Manda ajuda para entrar (`ajudarAEntrar`: só leva a `/recuperar`, sem código nem link secreto), convida o par em nome da pessoa (`convidarPeloPainel`: o par precisa aceitar, porque quem entra no casal passa a ver as metas e as fotos) e exclui a pessoa ou o casal inteiro (`excluirPeloPainel`, com o mesmo `tirar` de quem apaga a própria conta). Pede o nome digitado e um motivo, que vai no e-mail. Quem tem `dono` nunca sai por aqui. Não use `delete` direto no banco: a tela já cuida do par, da meta e dos troféus.
- Entrar por `/entrar?ir=painel` já abre o painel (`abrirAoEntrar`), porque a senha acabou de ser digitada. Quem já estava dentro confirma a senha.
- E-mail que não sai: `mandar` chama `emailFalhou` (`src/lib/falhas.ts`), que anota em `erros` com a tela "E-mail", acende a Saúde por 24 horas e avisa o celular de quem tem `dono`, uma vez por hora. Endereço que não existe (5.1.x) não conta.
- O que o painel lê: `src/lib/mensagens.ts` (caixa de entrada e respostas), `src/lib/numeros.ts` (pessoas, uso e saúde) e nada de valores, metas, bilhetes ou fotos dos casais. Se for mostrar algo novo, mude antes a Política de privacidade, a parte 3.
- Avaliação: `src/lib/avaliacao.ts` e `src/componentes/Avaliar.tsx`. Pergunta depois de 7 dias de conta e com alguma bolinha marcada, com a pessoa parada e sem surpresa, troféu ou passeio na frente. "Agora não" adia 30 dias, uma vez só (`usuarios.avaliar_apos`; 9999 é "não pergunte mais"). Também abre em Nós dois, Sua conta. É uma linha de `mensagens` com `nota` e `escolhas`. Nota 4 ou 5 sem comentário já nasce resolvida. Na média vale só a última de cada pessoa. Não gasta e-mail, então não há cópia no Gmail: some se o banco for restaurado de uma cópia.
- Presença: `marcarPresenca` pega carona em `/novidades` e grava no máximo uma vez por minuto. "Agora" quer dizer visto nos últimos 2 minutos. `presencas` guarda um dia por pessoa, por 90 dias. `limparPainel`, em `/lembretes`, cumpre os prazos: 90 dias, 12 meses para mensagens e 30 dias para erros.
- Erros do painel: `src/instrumentation.ts` conta código e rota na tabela `erros`. O texto do erro fica só nos registros da Vercel, porque pode trazer dado de alguém.
- As tabelas do painel ficam fora da cópia de segurança e o `restaurar.mjs` não as traz: o Gmail do Juntô tem as mensagens. Depois de restaurar, marque o dono de novo.
- Limite por rede: `src/lib/limites.ts` conta tentativas por hora com um resumo do IP (HMAC com `CRON_SECRET`), apagado em um dia. O campo escondido `site` do cadastro pega robôs simples.
- E-mails por rede: `cartas` conta por dia, e não por hora. Botão novo que manda e-mail para um endereço digitado? Passe por ele e por `podeEnviar`.
- Senha errada: `errosDeSenha` (`src/lib/limites.ts`) conta por conta e rede juntas, na tabela `tentativas`. Quem erra fica travado, o dono da conta não. As colunas `usuarios.falhas` e `bloqueado_ate` são de antes disso e não são mais usadas.
- Fotos: `src/lib/foto.ts` responde com `no-cache` e uma marca (`ETag`). O aparelho guarda a imagem, mas pergunta antes de mostrar; sem sessão, não mostra. A marca é o md5 feito pelo banco: se o aparelho já tem a foto, ela nem sai do banco (`fotoComMarca`), porque o Supabase gratuito dá 5 GB de saída por mês.
- Tabela nova? Ligue o RLS nela. Um teste reclama se faltar.
- Devolver uma cópia a um banco vazio: `npm run migrar` e depois `DATABASE_URL=... BLOB_READ_WRITE_TOKEN=... node scripts/restaurar.mjs copia.zip copia-lacrado.json`. As fotos são buscadas no armazenamento; cópias antigas as trazem dentro. O banco devolvido não conhece as cópias e fotos que já estavam no armazenamento: apague-as à mão depois de 30 dias. Cópias de antes de existirem vários casais também voltam.
- Tela inicial: pote, um cartão "Para hoje" e a cartela. `assuntosDeHoje` (`src/lib/hoje.ts`) decide a ordem dos assuntos; o primeiro aparece com o cartão fechado. Os primeiros passos saem dos dados e somem quando terminam ou em "Não mostrar mais" (`usuarios.passos_fechados`).
- Data do objetivo: colunas `prazo*` em `objetivo`, contas em `src/lib/prazo.ts`. Mudar a data recomeça a conta do ritmo; mudar só o valor, não.

## Teste de carga (28/12/2026)

Numa cópia local, com 1.000 casais inventados, 60 bolinhas marcadas por pessoa, PgBouncer em modo transação com os limites do plano grátis do Supabase (15 conexões, 200 clientes) e o site preso a um núcleo por servidor. Cada pessoa abre, espera novidades e faz algo a cada 10 a 30 segundos (marcar, provocar, trocar a foto, mudar de tela).

- Um servidor: 600 pessoas ao mesmo tempo com o toque em cerca de 23 ms no meio e 144 ms em 95% dos casos. Com 1.000, passa de 2 segundos.
- Três servidores: 1.000 pessoas em 31 ms (119 ms em 95%), 1.500 em 128 ms (1,3 s em 95%). Com 2.000, passa de 5 segundos. Nenhum pedido falhou.
- O primeiro a apertar é o processador do banco, e a maior parte vai em planejar consultas. O do Supabase grátis é compartilhado e mais fraco do que o do teste: conte com menos do que isso.
- O teste não tinha fotos. Medido depois, com três fotos de 250 KB: uma visita tirava 1,6 MB do banco, e isso acabava com os 5 GB do Supabase em cerca de 100 visitas por dia. Agora só a primeira vez de cada foto em cada aparelho.
- Sem contar as fotos, antes da velocidade acaba a cota da Vercel grátis: 1 milhão de pedidos por mês. Uma visita de 2 minutos faz 32 (eram 52), o que dá cerca de 1.000 visitas por dia.
- A Vercel não aceita teste de carga sem autorização. Não rode contra o endereço de verdade.
