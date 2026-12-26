-- Para que os dois estão guardando. Uma linha só; `base` é o que já foi gasto em objetivos anteriores.
create table if not exists objetivo (
  id smallint primary key default 1 check (id = 1),
  nome text not null check (char_length(nome) between 1 and 40),
  valor integer not null check (valor between 100 and 999999),
  base integer not null default 0 check (base >= 0),
  foto bytea check (octet_length(foto) <= 700000),
  mudado_em timestamptz not null default now()
);
create table if not exists apostas (
  mes text primary key check (mes ~ '^\d{4}-\d{2}$'),
  premio text not null check (char_length(premio) between 1 and 80),
  usuario_id smallint not null references usuarios (id) on delete cascade,
  mudada_em timestamptz not null default now()
);
create table if not exists provocacoes (
  id bigint generated always as identity primary key,
  de smallint not null references usuarios (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 80),
  criada_em timestamptz not null default now(),
  vista_em timestamptz
);
create index if not exists provocacoes_de on provocacoes (de, criada_em);
-- dia: 0 a 6 (domingo a sábado) no semanal, 1 a 31 no mensal, vazio no diário.
create table if not exists lembretes (
  usuario_id smallint primary key references usuarios (id) on delete cascade,
  tipo text not null check (tipo in ('dia', 'semana', 'mes')),
  dia smallint,
  hora smallint not null check (hora between 8 and 22),
  tratado_em date, -- último dia já resolvido, para não repetir
  check (case tipo when 'dia' then dia is null when 'semana' then dia between 0 and 6 else dia between 1 and 31 end)
);
alter table usuarios add column if not exists recuperacao_hash text;
alter table usuarios add column if not exists mes_visto text; -- último mês cujo resultado a pessoa já viu
