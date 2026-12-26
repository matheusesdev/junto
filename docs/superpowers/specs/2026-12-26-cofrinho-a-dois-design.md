# Cofrinho a dois: desenho

**Para quê:** um casal junta dinheiro competindo, para manter o hábito de guardar. O sistema só registra; não movimenta dinheiro. Uso principal: celular.

**Decidido com o usuário:** login; cada um com a própria tela; bolinhas de valor; cartela que se completa; total somado visível aos dois; ranking por valor e frequência.

**Abordagens das bolinhas:** cartela que se completa (escolhida: progresso visível, exige meta) ou bolinhas sem limite (mais livre, sem sensação de completar).

**Regras**
- Só duas contas. Criar conta exige o código de convite (`CODIGO_CONVITE`).
- Meta múltipla de 5, de R$ 100 a R$ 20.000. As bolinhas (5, 10, 20, 50, 100) somam exatamente a meta.
- Cada um marca só a própria cartela atual, e pode desfazer. Vê a do outro.
- Cartela completa libera uma nova. Meta só muda enquanto nada foi marcado.
- Ranking por mês ou geral, 4 disputas de 1 ponto: guardou mais, mais dias, maior sequência de semanas, maior valor num dia. Empate não pontua. Campeão do mês: mais pontos; desempate por total.
- Dias, semanas (segunda a domingo) e meses no horário de São Paulo.

**Decisões técnicas:** Next.js + Postgres; senhas com scrypt; sessão em cookie httpOnly; visual Carteira (skill estilo-mongarde) com componentes EasyUI, a pedido do usuário; tela atualiza sozinha a cada 20 s.

**Fora do escopo:** conexão com banco, mais de duas pessoas, recuperação de senha por e-mail, registro com data passada.
