-- De quanto em quanto tempo cada pessoa separa o dinheiro. Sem linha aqui, é por semana, como sempre foi.
-- `desde` é o mês em que a escolha começa a valer no ranking: os meses que já passaram continuam contados do jeito em que foram jogados.
create table if not exists ritmos (
  usuario_id integer not null references usuarios (id) on delete cascade,
  desde text not null check (desde ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  ritmo text not null check (ritmo in ('semana', 'mes')),
  primary key (usuario_id, desde)
);
alter table ritmos enable row level security;
