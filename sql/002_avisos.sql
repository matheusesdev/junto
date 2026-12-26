-- Até quando as marcações de cada pessoa já viraram aviso para o par.
alter table usuarios add column if not exists avisado_ate timestamptz not null default now();
-- Celulares que pediram avisos. Sair da conta apaga a sessão e, com ela, o aparelho.
create table if not exists aparelhos (
  endpoint text primary key check (char_length(endpoint) <= 1000),
  sessao_hash text not null references sessoes (token_hash) on delete cascade,
  p256dh text not null,
  auth text not null,
  criado_em timestamptz not null default now()
);
