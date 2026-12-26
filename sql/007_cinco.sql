-- O que a conta rendeu. Entra no pote e no objetivo, mas não é bolinha: não dá ponto nem troféu de guardar.
create table if not exists rendimentos (
  id bigint generated always as identity primary key,
  usuario_id smallint not null references usuarios (id) on delete cascade, -- quem anotou
  valor integer not null check (valor between 1 and 999999),
  criado_em timestamptz not null default clock_timestamp()
);
-- Bilhetes que só abrem num ponto do caminho. `base` diz de qual objetivo é, como em marcos.
create table if not exists bilhetes (
  id bigint generated always as identity primary key,
  de smallint not null references usuarios (id) on delete cascade,
  base integer not null check (base >= 0),
  objetivo text not null check (char_length(objetivo) between 1 and 40),
  parte smallint not null check (parte in (25, 50, 75, 100)),
  texto text not null check (char_length(texto) between 1 and 500),
  escrito_em timestamptz not null default now(),
  mudado_em timestamptz not null default clock_timestamp(),
  aberto_em timestamptz,
  unique (de, base, parte)
);
-- Meses sem disputa: os dois contra uma meta só.
create table if not exists meses_em_dupla (
  mes text primary key check (mes ~ '^\d{4}-\d{2}$'),
  meta integer not null check (meta between 50 and 99999),
  usuario_id smallint not null references usuarios (id) on delete cascade,
  mudado_em timestamptz not null default clock_timestamp()
);
-- Cópias de segurança já guardadas fora do banco.
create table if not exists copias (
  arquivo text primary key,
  feita_em timestamptz not null default clock_timestamp(),
  bytes integer not null
);
