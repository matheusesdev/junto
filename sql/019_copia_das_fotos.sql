-- As fotos que já estão na cópia de segurança. Cada uma vai uma vez só, com o md5 dela no nome, e não todo dia de novo.
-- `usada_em` é a última cópia que apontou para ela: 30 dias depois, sai do armazenamento junto com essa cópia.
create table if not exists copias_fotos (
  marca text primary key,
  usada_em timestamptz not null
);
alter table copias_fotos enable row level security;
