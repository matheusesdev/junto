-- Fotos do caminho até o objetivo, uma em cada quarto. `base` diz de qual objetivo é: ela muda a cada um que começa.
create table if not exists marcos (
  id bigint generated always as identity primary key,
  base integer not null check (base >= 0),
  objetivo text not null check (char_length(objetivo) between 1 and 40),
  parte smallint not null check (parte in (25, 50, 75, 100)),
  usuario_id smallint not null references usuarios (id) on delete cascade,
  foto bytea not null check (octet_length(foto) <= 700000),
  frase text not null default '' check (char_length(frase) <= 80),
  criado_em timestamptz not null default now(),
  mudado_em timestamptz not null default clock_timestamp(),
  unique (base, parte)
);
alter table usuarios add column if not exists marco_visto bigint; -- último marco que a pessoa já comemorou: base * 1000 + parte
