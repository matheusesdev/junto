-- Abertura ao público: qual versão dos termos cada pessoa aceitou, e quando. Vazio em quem entrou antes deles: o site pede ao abrir.
alter table usuarios add column if not exists termos_versao text;
alter table usuarios add column if not exists termos_em timestamptz;

-- Quantas vezes a mesma rede tentou algo, para segurar robôs. Guarda só um resumo do endereço, por um dia.
create table if not exists tentativas (
  id bigint generated always as identity primary key,
  chave text not null,
  em timestamptz not null default now()
);
create index if not exists tentativas_chave on tentativas (chave, em);
alter table tentativas enable row level security;
