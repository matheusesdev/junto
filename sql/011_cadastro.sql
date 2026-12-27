-- Cadastro com e-mail. Quem já tinha conta continua entrando com o usuário e cadastra o e-mail quando quiser.
alter table usuarios add column if not exists sobrenome text check (char_length(sobrenome) between 1 and 60);
alter table usuarios add column if not exists email text check (email = lower(email) and char_length(email) between 6 and 254);
create unique index if not exists usuarios_email on usuarios (email);
alter table usuarios alter column login drop not null;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'usuarios_entra_com' and conrelid = 'usuarios'::regclass) then
    alter table usuarios add constraint usuarios_entra_com check (login is not null or email is not null);
  end if;
end $$;

-- Códigos enviados por e-mail, à espera de alguém digitar. A conta nova só nasce depois disso; até lá, os dados dela ficam aqui.
create table if not exists confirmacoes (
  token_hash text primary key, -- o token fica só no navegador de quem pediu
  tipo text not null check (tipo in ('conta', 'senha', 'email')),
  email text not null,
  serve boolean not null, -- falso quando o e-mail já tem conta (ou não tem nenhuma): a tela é a mesma, mas nenhum código funciona
  codigo_hash text not null,
  usuario_id integer references usuarios (id) on delete cascade,
  dados jsonb,
  tentativas smallint not null default 0,
  envios smallint not null default 1,
  enviado_em timestamptz not null default now(),
  expira_em timestamptz not null
);
alter table confirmacoes enable row level security;

-- Para ninguém encher a caixa de outra pessoa nem gastar o limite diário do Gmail. Guarda só o resumo do endereço, por um dia.
create table if not exists envios (
  id bigint generated always as identity primary key,
  para text not null,
  de_verdade boolean not null,
  em timestamptz not null default now()
);
create index if not exists envios_para on envios (para, em);
alter table envios enable row level security;

-- Um link por casal. O token fica inteiro para a pessoa poder copiar o mesmo link de novo; ele vence em 7 dias e some ao ser usado.
create table if not exists convites (
  casal_id integer primary key references casais (id) on delete cascade,
  de integer not null,
  token text not null unique,
  expira_em timestamptz not null,
  foreign key (de, casal_id) references usuarios (id, casal_id) on delete cascade
);
alter table convites enable row level security;
