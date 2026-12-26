-- Dinheiro que saiu do pote. As bolinhas continuam marcadas; o que há no pote é a soma delas menos isto.
create table if not exists retiradas (
  id bigint generated always as identity primary key,
  usuario_id smallint not null references usuarios (id) on delete cascade,
  valor integer not null check (valor between 1 and 999999),
  motivo text not null check (char_length(motivo) between 1 and 60),
  do_objetivo boolean not null, -- gasto no próprio objetivo: não baixa o andamento dele
  criada_em timestamptz not null default clock_timestamp()
);
-- Quanto havia de verdade na conta ou no pote, e quanto o Cofrinho esperava naquela hora.
create table if not exists conferencias (
  id bigint generated always as identity primary key,
  usuario_id smallint not null references usuarios (id) on delete cascade,
  valor integer not null check (valor between 0 and 999999),
  esperado integer not null check (esperado >= 0),
  feita_em timestamptz not null default clock_timestamp()
);
alter table usuarios add column if not exists desafio_visto integer; -- última semana cujo desafio a pessoa já comemorou
