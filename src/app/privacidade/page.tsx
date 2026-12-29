import type { Metadata } from "next";
import Link from "next/link";
import { Documento } from "@/componentes/Documento";
import { contato, RESPONSAVEL } from "@/lib/termos";

export const metadata: Metadata = { title: "Política de privacidade" };
export const dynamic = "force-dynamic";

/** O que é guardado, para quê, com que base na LGPD e até quando. Tabela nova no banco? Ela precisa aparecer aqui. */
const DADOS: { o: string; que: string; para: string; base: string; ate: string }[] = [
  { o: "Conta", que: "Nome, sobrenome, e-mail (ou usuário, nas contas mais antigas) e senha. A senha é guardada embaralhada, de um jeito que nem nós conseguimos ler. Também a data do cadastro e do aceite dos Termos, e a cor que você escolher para o Juntô.", para: "Criar sua conta, deixar você entrar e mostrar seu nome ao seu par.", base: "Execução do contrato com você (art. 7º, V).", ate: "Até você apagar a conta." },
  { o: "O que vocês registram", que: "Cartelas, valores guardados e retirados com o motivo, rendimentos, conferências, a meta do casal e como vocês a dividem, datas, apostas, troféus, fotos, frases, bilhetes e provocações.", para: "Fazer o Juntô funcionar para vocês dois.", base: "Execução do contrato (art. 7º, V).", ate: "Até você apagar a conta. Várias coisas dá para apagar antes, uma a uma." },
  { o: "Sua meta pessoal", que: "O nome, o valor e o que você marcou nela, se você criar uma.", para: "Acompanhar uma meta que é só sua. O seu par não vê.", base: "Execução do contrato com você (art. 7º, V).", ate: "Até você apagar a meta ou a conta." },
  { o: "E-mail de quem você convida", que: "O e-mail do seu par, se você pedir para mandarmos o convite. Ele recebe seu nome e sobrenome e um link.", para: "Entregar o convite e já deixar o e-mail preenchido para ele.", base: "Interesse legítimo seu e de quem é convidado, com um uso só (art. 7º, IX). Quem recebeu e não quer pode ignorar, ou pedir para apagarmos o e-mail.", ate: "Até a pessoa entrar, você cancelar ou o convite vencer, em 7 dias. A mensagem enviada segue o prazo das mensagens por e-mail." },
  { o: "Avisos no celular", que: "O endereço que o navegador cria para entregar avisos, e o dia e a hora do lembrete.", para: "Enviar os avisos que você pediu.", base: "Execução do que você pediu ao ligar os avisos (art. 7º, V). Você desliga quando quiser.", ate: "Até você desligar os avisos, sair da conta ou apagá-la." },
  { o: "Entrada", que: "Um registro de cada aparelho em que a conta está aberta, só com a data em que ele vence, e a contagem de senhas erradas seguidas.", para: "Manter você dentro da conta e barrar quem tenta adivinhar a senha.", base: "Execução do contrato e interesse legítimo em proteger as contas (art. 7º, V e IX).", ate: "Até você sair ou, no máximo, 90 dias depois de entrar." },
  { o: "Uso do Juntô", que: "O dia e a hora em que você usou o Juntô pela última vez e em quais dias você usou. Não anotamos o que você fez nem quais telas abriu.", para: "Saber quantas pessoas usam o Juntô, quem está usando no momento e se ele continua útil.", base: "Interesse legítimo em cuidar do serviço e melhorá-lo (art. 7º, IX). Você pode se opor escrevendo para nós.", ate: "Os dias, por 90 dias. O último uso, até você apagar a conta." },
  { o: "Códigos por e-mail e convites", que: "Os dados do cadastro que ainda não foi confirmado, um resumo do código enviado, um resumo do e-mail que recebeu e o link do convite.", para: "Confirmar que o e-mail é seu e trazer o seu par.", base: "Passos para criar o contrato, pedidos por você, e interesse legítimo em evitar abuso (art. 7º, V e IX).", ate: "O código vale 10 minutos, e os dados de cadastro sem confirmação são apagados em até um dia. O resumo do e-mail fica cerca de um dia. O convite vale 7 dias." },
  { o: "Endereço de internet (IP)", que: "Um resumo do endereço da sua rede ao entrar, criar conta, pedir código ou contar um problema. O Juntô não guarda o endereço em si.", para: "Barrar robôs e tentativas em excesso.", base: "Interesse legítimo em proteger o serviço e as pessoas (art. 7º, IX).", ate: "Cerca de um dia. A Vercel, que hospeda o site, também mantém registros técnicos próprios por um período curto." },
  { o: "Mensagens", que: "As mensagens que o Juntô manda para você e as que você manda para nós, com o seu endereço. Se você usar a opção Contar um problema, vão também o que você escreveu, as imagens e o vídeo que juntar, seu nome, o número da sua conta, o nome da tela e o tipo do aparelho e do navegador. Se você avaliar o Juntô, vão a nota, o que marcar e escrever, seu nome e o tipo do aparelho e do navegador; a avaliação não passa pelo Gmail, só a nossa resposta. Tudo fica no banco de dados do Juntô, junto com a nossa resposta, e o resto também na caixa do Gmail do Juntô.", para: "Atender você, corrigir problemas e comprovar o que foi enviado.", base: "Execução do contrato e exercício de direitos (art. 7º, V e VI).", ate: "Até 12 meses, ou antes, se você pedir. A contagem de quantos problemas você contou, usada para evitar abuso, fica cerca de um dia. O vídeo fica no armazenamento da Vercel por até 30 dias e sai em até dois dias, se você desistir no meio." },
  { o: "Cópias de segurança", que: "Uma cópia diária de quase tudo o que está acima, menos os códigos, os convites, as entradas, os dias de uso, as mensagens para nós, os endereços de avisos e os resumos de IP.", para: "Recuperar os dados de vocês se algo der errado.", base: "Execução do contrato: não perder o que você confiou ao Juntô (art. 7º, V).", ate: "Cada cópia é apagada depois de cerca de 30 dias." },
];

export default function Pagina() {
  const email = contato();
  const mail = <a href={`mailto:${email}`}>{email}</a>;
  return (
    <Documento titulo="Política de privacidade">
      <div className="cf-doc-resumo">
        <p><b>Em poucas palavras</b></p>
        <ul>
          <li>Guardamos só o que o Juntô precisa para funcionar.</li>
          <li>O seu par vê o que você registra para o casal. A sua meta pessoal, não. Outros casais, nunca.</li>
          <li>Não vendemos dados, não mostramos anúncios e não seguimos você pela internet.</li>
          <li>Você pode baixar ou apagar seus dados sozinho, a qualquer momento.</li>
        </ul>
      </div>

      <h2>1. Quem cuida dos seus dados</h2>
      <p>O responsável é {RESPONSAVEL}, pessoa física, no Brasil. A lei chama esse papel de controlador. Para qualquer pedido ou dúvida sobre seus dados, escreva para {mail}. Este é o canal oficial de atendimento.</p>
      <p>Esta política segue a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, a LGPD) e o Marco Civil da Internet (Lei nº 12.965/2014).</p>

      <h2>2. O que guardamos, para quê e até quando</h2>
      <dl>
        {DADOS.map((d) => (
          <div key={d.o}>
            <dt>{d.o}</dt>
            <dd>{d.que}</dd>
            <dd><b>Para quê:</b> {d.para}</dd>
            <dd><b>O que a lei permite:</b> {d.base}</dd>
            <dd><b>Até quando:</b> {d.ate}</dd>
          </div>
        ))}
      </dl>
      <p>Sem nome, e-mail e senha não dá para criar a conta. Fotos, frases, mensagens, avisos e contar um problema são opcionais.</p>
      <p>Os textos são livres. <b>Evite escrever dados sensíveis,</b> como os de saúde ou religião, documentos, senhas ou dados de cartão. O Juntô não precisa deles.</p>

      <h2>3. Quem vê</h2>
      <ul>
        <li><b>O seu par</b> vê seu nome e tudo o que você registra para o casal, e pode baixar relatórios e cópias com isso. Ele <b>não vê a sua meta pessoal</b> nem a sua senha. O seu e-mail ele também não vê, a não ser que tenha digitado esse e-mail para convidar você. Seu sobrenome aparece no convite e na cópia dos dados do casal.</li>
        <li><b>Quem recebe o convite,</b> por link ou e-mail, vê seu nome e sobrenome.</li>
        <li><b>O responsável pelo Juntô</b> tem acesso ao banco de dados para manter o serviço. No dia a dia, ele e uma segunda pessoa, que cuida do Juntô com ele, usam um painel que mostra o seu nome e sobrenome, o seu e-mail, a data da conta, quem é o seu par, o e-mail do convite que você mandou, quando usou o Juntô e as mensagens que mandou para nós. Pelo painel, eles também podem mandar a você um e-mail de ajuda para entrar, convidar o seu par quando você pedir e excluir uma conta, com um aviso por e-mail dizendo o motivo. O painel não mostra valores, metas, bilhetes nem fotos do casal. Fora dele, o responsável só olha dados de alguém quando for preciso para corrigir um problema, atender um pedido seu ou cumprir a lei.</li>
        <li><b>As empresas da parte 4</b> guardam ou transportam os dados por nós.</li>
        <li><b>Autoridades,</b> só quando a lei ou uma ordem judicial obrigar.</li>
      </ul>
      <p>Não vendemos, não alugamos e não trocamos dados. Também não tomamos decisões automáticas que afetem seus direitos: ranking e troféus são só parte do jogo.</p>

      <h2>4. Empresas que nos ajudam e dados fora do Brasil</h2>
      <ul>
        <li><b>Supabase:</b> guarda o banco de dados, em São Paulo.</li>
        <li><b>Vercel:</b> hospeda o site, que funciona em São Paulo, guarda as cópias de segurança e o vídeo que você juntar ao contar um problema.</li>
        <li><b>Google (Gmail):</b> entrega os e-mails com códigos, convites e avisos da conta, e recebe o que você escreve para nós.</li>
        <li><b>O serviço de avisos do seu navegador</b> (Google, Apple, Mozilla ou Microsoft): entrega os avisos no celular, se você ligar.</li>
      </ul>
      <p>Essas empresas são estrangeiras. Por isso, parte dos dados pode ser guardada ou acessada <b>fora do Brasil, principalmente nos Estados Unidos</b>. Isso inclui as cópias de segurança, os e-mails, os avisos e o suporte técnico delas. Acontece de forma contínua, pelo tempo indicado na parte 2, e só para o Juntô funcionar.</p>
      <p>A LGPD permite esse envio quando ele é necessário para cumprir o contrato com você (art. 33, IX). Cada empresa trata os dados em nosso nome, dentro do serviço que presta, e responde pela segurança da parte dela. Nós respondemos perante você. Seus direitos são os mesmos, e você pode nos pedir mais detalhes sobre esse envio.</p>

      <h2>5. Cookies e memória do navegador</h2>
      <p>Usamos só o necessário. Não há cookies de propaganda nem de medição, e por isso não aparece aviso de cookies.</p>
      <ul>
        <li><b>sessao:</b> mantém você dentro da conta por até 90 dias.</li>
        <li><b>pedido:</b> lembra, por 10 minutos, que você está esperando um código.</li>
        <li><b>Memória do navegador:</b> guarda, só no seu aparelho, se você prefere o tema escuro e o som ligado e em que parte do passeio guiado você parou.</li>
      </ul>

      <h2>6. Seus direitos</h2>
      <p>O art. 18 da LGPD garante que você pode, de graça e a qualquer momento:</p>
      <ul>
        <li>confirmar se tratamos seus dados e acessar todos eles;</li>
        <li>corrigir o que estiver errado, incompleto ou desatualizado;</li>
        <li>pedir para tornar anônimo, bloquear ou apagar o que for desnecessário, excessivo ou usado fora da lei;</li>
        <li>levar seus dados para outro serviço;</li>
        <li>apagar os dados tratados com o seu consentimento;</li>
        <li>saber com quem compartilhamos seus dados;</li>
        <li>saber que pode não dar o consentimento, e o que acontece nesse caso;</li>
        <li>retirar o consentimento e se opor a um uso que descumpra a lei.</li>
      </ul>
      <p><b>Sozinho, dentro do Juntô,</b> em Nós dois, Sua conta: baixar seus dados, mudar nome, e-mail e senha e <Link href="/apagar-conta">apagar a conta</Link>. Os avisos se desligam na mesma tela.</p>
      <p><b>Por e-mail,</b> em {mail}: qualquer outro pedido. Respondemos em até 15 dias. Podemos pedir uma confirmação de que é você, como responder pelo e-mail da conta.</p>
      <p>Se não ficar satisfeito, você pode reclamar à <a href="https://www.gov.br/anpd" target="_blank" rel="noreferrer">ANPD</a>, a autoridade que cuida da proteção de dados no Brasil, ou ao Procon.</p>

      <h2>7. O que acontece quando você apaga a conta</h2>
      <ul>
        <li>Na hora, saem do Juntô a sua conta, cartelas, meta pessoal, retiradas, fotos do caminho, bilhetes, provocações, apostas, troféus, dias de uso e as mensagens guardadas no nosso painel. Um vídeo que você tenha mandado sai em até 30 dias.</li>
        <li>O seu par, se houver, continua com o que é dele e com a meta do casal, incluindo a foto dela. Se quiser tirar essa foto, faça isso antes de apagar a conta.</li>
        <li>Se você estava sozinho, a meta do casal também é apagada.</li>
        <li>Nas cópias de segurança, seus dados somem em cerca de 30 dias. Até lá, elas só servem para recuperar o sistema.</li>
        <li>As mensagens trocadas por e-mail seguem o prazo da parte 2. Para apagá-las antes, escreva para nós.</li>
        <li>O que o seu par já tiver baixado fica com ele, e não conseguimos apagar.</li>
      </ul>

      <p><b>O que a lei manda guardar.</b> Quem apaga a conta tem direito à eliminação dos dados, e só fica o que a lei obrigar (LGPD, art. 16; Marco Civil, art. 7º, X). Hoje, nenhuma dessas regras nos obriga a guardar algo da sua conta:</p>
      <ul>
        <li>O Marco Civil (art. 15) manda guardar por 6 meses a data, a hora e o IP dos acessos, mas só a empresas com fins econômicos. O Juntô é um projeto gratuito de pessoa física.</li>
        <li>Se houver um incidente de segurança, a ANPD exige guardar por 5 anos o relatório do que aconteceu. Ele descreve o caso, sem a sua conta.</li>
        <li>Se uma ordem judicial mandar guardar algo, guardaremos só o que ela pedir.</li>
      </ul>

      <h2>8. Segurança</h2>
      <p>Usamos conexão cifrada, senhas embaralhadas, códigos com prazo e limite de tentativas, e separação entre os casais conferida por testes. Nenhum sistema é totalmente seguro. Se acontecer um incidente que possa trazer risco ou dano relevante a você, avisaremos você e a ANPD nos prazos da lei, dizendo o que houve e o que fazer.</p>

      <h2>9. Menores de 18 anos</h2>
      <p>O Juntô não é para menores de 18 anos, e não guardamos dados deles de propósito. Se você souber de uma conta assim, escreva para {mail} para que ela seja apagada.</p>

      <h2>10. Mudanças nesta política</h2>
      <p>A data no começo mostra a versão em vigor. Se algo importante mudar, avisaremos dentro do Juntô antes de você continuar usando.</p>
    </Documento>
  );
}
