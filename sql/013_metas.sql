-- Como a meta do casal é dividida. `parte1` é a porcentagem de quem é o lado 1; o lado 2 fica com o resto.
-- Com os dois no casal, ela só muda quando um propõe e o outro aceita.
alter table objetivo add column if not exists parte1 smallint not null default 50 check (parte1 between 10 and 90 and parte1 % 5 = 0);
alter table objetivo add column if not exists proposta smallint check (proposta between 10 and 90 and proposta % 5 = 0); -- o parte1 proposto
alter table objetivo add column if not exists proposta_de smallint check (proposta_de in (1, 2)); -- o lado de quem propôs

-- Contra que valor a bolinha compete no ranking: a parte da pessoa na meta do casal. Vazio: vale o valor da cartela.
alter table bolinhas add column if not exists regua integer check (regua > 0);

-- Metas pessoais. Em tabelas próprias de propósito: nada do que é do casal chega aqui por engano.
create table if not exists metas_pessoais (
  id bigint generated always as identity primary key,
  usuario_id integer not null references usuarios (id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  valor integer not null check (valor between 100 and 999995 and valor % 5 = 0),
  criada_em timestamptz not null default now(),
  terminada_em timestamptz -- preenchida quando a pessoa alcança e parte para a próxima
);
create unique index if not exists metas_pessoais_uma on metas_pessoais (usuario_id) where terminada_em is null; -- uma de cada vez
create index if not exists metas_pessoais_de on metas_pessoais (usuario_id);
alter table metas_pessoais enable row level security;

-- `etapa` é a cartela: uma meta grande vem em várias, de até R$ 20.000.
create table if not exists bolinhas_pessoais (
  id bigint generated always as identity primary key,
  meta_id bigint not null references metas_pessoais (id) on delete cascade,
  etapa smallint not null check (etapa > 0),
  posicao smallint not null,
  valor smallint not null check (valor > 0),
  marcada_em timestamptz,
  unique (meta_id, etapa, posicao)
);
alter table bolinhas_pessoais enable row level security;

-- Convite por e-mail. `prova_hash` é o resumo de um segredo que só vai na mensagem: quem chega com ele mostrou que o e-mail é seu.
alter table convites add column if not exists email text check (email = lower(email) and char_length(email) between 6 and 254);
alter table convites add column if not exists prova_hash text;
