-- "Avalie o Juntô": as estrelas chegam na mesma caixa de entrada das outras mensagens.
-- Quando pode perguntar de novo. Vazio: ainda não perguntou. 9999: não pergunta mais.
alter table usuarios add column if not exists avaliar_apos timestamptz;

alter table mensagens add column if not exists nota smallint check (nota between 1 and 5);
alter table mensagens add column if not exists escolhas text[] not null default '{}';
alter table mensagens drop constraint if exists mensagens_tipo_check;
alter table mensagens add constraint mensagens_tipo_check check (tipo in ('defeito', 'estranho', 'ideia', 'avaliacao'));
-- Só a avaliação pode vir sem texto, e só ela tem nota.
alter table mensagens drop constraint if exists mensagens_texto_check;
alter table mensagens add constraint mensagens_texto_check check (char_length(texto) <= 2000 and (tipo = 'avaliacao' or texto <> ''));
alter table mensagens drop constraint if exists mensagens_nota_so_na_avaliacao;
alter table mensagens add constraint mensagens_nota_so_na_avaliacao check ((tipo = 'avaliacao') = (nota is not null));
create index if not exists mensagens_notas on mensagens (usuario_id, id desc) where nota is not null;
