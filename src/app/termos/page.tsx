import type { Metadata } from "next";
import Link from "next/link";
import { Documento } from "@/componentes/Documento";
import { contato, RESPONSAVEL } from "@/lib/termos";

export const metadata: Metadata = { title: "Termos de uso" };
export const dynamic = "force-dynamic"; // o e-mail de contato vem do servidor

export default function Pagina() {
  const email = contato();
  return (
    <Documento titulo="Termos de uso">
      <div className="cf-doc-resumo">
        <p><b>Em poucas palavras</b></p>
        <ul>
          <li>O Juntô é grátis e serve para um casal acompanhar o que guarda.</li>
          <li><b>O Juntô não é banco e não guarda dinheiro.</b> Ele só anota o que vocês contam.</li>
          <li>É para maiores de 18 anos.</li>
          <li>O seu par vê o que você registra para o casal. A sua meta pessoal, só você vê.</li>
          <li>Você pode baixar seus dados e apagar a conta quando quiser.</li>
        </ul>
        <p>Este resumo ajuda a ler, mas o que vale é o texto completo abaixo.</p>
      </div>

      <h2>1. Quem oferece o Juntô</h2>
      <p>O Juntô é um projeto pessoal e gratuito de {RESPONSAVEL}, pessoa física, no Brasil. Para falar sobre qualquer assunto, escreva para <a href={`mailto:${email}`}>{email}</a>.</p>

      <h2>2. O que ele faz</h2>
      <p>Cada pessoa do casal monta uma cartela e marca as bolinhas conforme guarda dinheiro. O Juntô soma, compara, mostra o progresso da meta do casal e envia lembretes, se você ligar. Cada um também pode ter uma meta pessoal, que o outro não vê.</p>
      <p><b>O dinheiro fica com vocês, onde vocês escolherem guardar.</b> O Juntô não recebe, não transfere, não investe e não tem acesso a contas bancárias. Ele nunca pede senha de banco, número de cartão ou Pix. Os valores são os que vocês digitam, e as previsões são contas simples feitas com eles. Nada aqui é conselho financeiro ou de investimento.</p>

      <h2>3. Quem pode usar</h2>
      <p>Só pessoas com 18 anos ou mais. Ao criar a conta, você declara ter essa idade. Se soubermos que uma conta é de alguém mais novo, ela será encerrada e os dados, apagados.</p>

      <h2>4. Sua conta</h2>
      <ul>
        <li>Use seu nome e um e-mail seu, e mantenha os dois corretos. Você pode mudá-los em Nós dois, Sua conta.</li>
        <li>Guarde sua senha e não a conte a ninguém, nem ao seu par. O Juntô nunca pede sua senha ou o código por mensagem.</li>
        <li>Se achar que alguém entrou na sua conta, troque a senha em Nós dois, Sua conta, ou em &quot;Esqueci a senha&quot;, e nos avise. Trocar a senha tira a conta dos outros aparelhos.</li>
      </ul>

      <h2>5. Você e o seu par</h2>
      <p>Mande o convite, por link ou e-mail, só para a pessoa com quem você quer guardar dinheiro, e só se ela quiser receber. Depois que ela entra, <b>vocês dois veem</b> os nomes, os valores guardados e retirados, os motivos, a meta do casal, as fotos, as apostas e as mensagens que um deixa para o outro. Os dois podem mudar o nome, o valor, a data e a foto da meta. <b>A divisão entre vocês só muda se os dois aceitarem.</b> Os dois também podem baixar relatórios e cópias com esses dados.</p>
      <p>A divisão, os combinados sobre o dinheiro, as apostas e os prêmios são entre vocês. O Juntô não participa deles e não decide quem tem razão.</p>

      <h2>6. O que não pode</h2>
      <ul>
        <li>Entrar na conta de outra pessoa ou se passar por alguém.</li>
        <li>Ameaçar, perseguir, controlar ou humilhar alguém pelo Juntô.</li>
        <li>Enviar foto ou texto ilegal, ou que você não tenha direito de usar, incluindo imagens íntimas e imagens de crianças em situação de exposição.</li>
        <li>Atacar o site, usar robôs ou tentar ver dados de outros casais.</li>
      </ul>

      <h2>7. O que é seu continua seu</h2>
      <p>As fotos e os textos que você coloca são seus. Você só permite que o Juntô os guarde e mostre a você e ao seu par, para o serviço funcionar. Eles não são publicados nem usados em propaganda. Essa permissão acaba quando você apaga o conteúdo ou a conta, com o prazo das cópias de segurança explicado na <Link href="/privacidade">Política de privacidade</Link>.</p>
      <p>O nome, a marca e o desenho do Juntô são do responsável pelo projeto. O código é público, e algumas partes seguem licenças próprias.</p>

      <h2>8. Preço</h2>
      <p>O Juntô é grátis e não tem anúncios. Nada será cobrado de você sem que você aceite antes, de forma clara.</p>

      <h2>9. Se algo falhar</h2>
      <p>Cuidamos para o Juntô funcionar bem e fazemos cópias de segurança. Mesmo assim, ele pode ficar fora do ar, mudar ou ter erros. Confira os números importantes na sua conta ou no lugar onde o dinheiro está, e baixe uma cópia de vez em quando.</p>
      <p><b>Nada nestes Termos tira ou diminui direitos que a lei garante a você,</b> como os do Código de Defesa do Consumidor e da Lei Geral de Proteção de Dados, nem a responsabilidade que a lei dá a quem oferece o serviço.</p>

      <h2>10. Encerrar a conta</h2>
      <p>Você pode apagar a sua conta quando quiser, sem explicar o motivo, em Nós dois, <Link href="/apagar-conta">Apagar minha conta</Link>.</p>
      <p>Podemos suspender ou encerrar uma conta que descumpra a parte 6. Avisaremos por e-mail o motivo, e você poderá responder e pedir seus dados. O aviso só vem depois se for preciso agir na hora para proteger alguém ou cumprir a lei.</p>
      <p>Se um dia o Juntô acabar, avisaremos por e-mail com pelo menos 30 dias de antecedência, para você baixar tudo.</p>

      <h2>11. Mudanças nestes Termos</h2>
      <p>Se mudarmos algo importante, o Juntô mostrará o novo texto e pedirá seu aceite antes de continuar. Se você não concordar, pode baixar seus dados e apagar a conta.</p>

      <h2>12. Lei e solução de problemas</h2>
      <p>Valem as leis do Brasil. Se algo der errado, escreva para nós primeiro: costuma ser o jeito mais rápido. Se não resolver, você pode procurar o Procon ou a Justiça, inclusive na cidade onde mora.</p>
    </Documento>
  );
}
