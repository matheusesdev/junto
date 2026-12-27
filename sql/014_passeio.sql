-- Quando a pessoa terminou, ou pulou, o passeio guiado. Vazio: ele abre no próximo acesso.
-- Quem já tinha conta antes desta coluna fica como se já tivesse feito, e pode refazer em Nós dois.
alter table usuarios add column if not exists passeio_em timestamptz default now();
alter table usuarios alter column passeio_em drop default;
