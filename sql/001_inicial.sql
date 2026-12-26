create table if not exists usuarios (
  id smallint primary key check (id in (1, 2)), -- o sistema é de duas pessoas
  nome text not null check (char_length(nome) between 1 and 30),
  login text not null unique check (login = lower(login)),
  senha_hash text not null,
  falhas smallint not null default 0,
  bloqueado_ate timestamptz,
  criado_em timestamptz not null default now()
);

create table if not exists sessoes (
  token_hash text primary key,
  usuario_id smallint not null references usuarios (id) on delete cascade,
  expira_em timestamptz not null
);

create table if not exists cartelas (
  id bigint generated always as identity primary key,
  usuario_id smallint not null references usuarios (id),
  numero integer not null check (numero > 0),
  meta integer not null check (meta between 100 and 20000 and meta % 5 = 0),
  criada_em timestamptz not null default now(),
  unique (usuario_id, numero)
);

create table if not exists bolinhas (
  id bigint generated always as identity primary key,
  cartela_id bigint not null references cartelas (id) on delete cascade,
  posicao integer not null,
  valor smallint not null check (valor in (5, 10, 20, 50, 100)),
  marcada_em timestamptz,
  unique (cartela_id, posicao)
);
