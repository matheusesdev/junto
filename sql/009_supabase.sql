-- Último sinal de vida do banco (src/lib/acordar.ts). Uma linha só.
create table if not exists sinal_de_vida (
  id smallint primary key check (id = 1),
  em timestamptz not null
);
-- O Supabase oferece uma porta pública de dados. Com isto ligado e nenhuma permissão criada, ela não mostra nada.
-- O Juntô é dono das tabelas e continua lendo e gravando. Tabela nova? Ligue também nela.
do $$
declare t text;
begin
  for t in select relname from pg_class where relkind = 'r' and relnamespace = current_schema()::regnamespace and not relrowsecurity loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;
