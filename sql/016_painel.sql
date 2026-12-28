-- Painel do dono (/painel): quem pode abrir, quem está usando e as mensagens que chegam.
-- Ninguém nasce dono. Marca-se à mão, no banco: update usuarios set dono = true where id = ...
alter table usuarios add column if not exists dono boolean not null default false;
-- Quando a pessoa usou o Juntô pela última vez. Anda no máximo uma vez por minuto.
alter table usuarios add column if not exists visto_em timestamptz;
-- O painel pede a senha de novo, e só vale neste aparelho, até esta hora.
alter table sessoes add column if not exists painel_ate timestamptz;

-- Um registro por pessoa por dia de uso, sem dizer o que ela fez. Some depois de 90 dias.
create table if not exists presencas (
  dia date not null,
  usuario_id integer not null references usuarios (id) on delete cascade,
  primary key (dia, usuario_id)
);
create index if not exists presencas_usuario on presencas (usuario_id, dia);
alter table presencas enable row level security;

-- O que chega por "Contar um problema". Também vai para o Gmail do Juntô, que serve de cópia.
create table if not exists mensagens (
  id bigint generated always as identity primary key,
  usuario_id integer references usuarios (id) on delete cascade, -- vazio: quem escreveu não estava na conta
  email text, -- digitado por quem não tem e-mail na conta; não foi conferido
  tipo text not null check (tipo in ('defeito', 'estranho', 'ideia')),
  texto text not null check (char_length(texto) between 1 and 2000),
  tela text,
  codigo text,
  aparelho text not null,
  navegador text,
  video text, -- caminho no armazenamento privado
  anexos_fora boolean not null default false, -- algum anexo ficou só no Gmail, para não encher o banco
  situacao text not null default 'nova' check (situacao in ('nova', 'respondida', 'resolvida')),
  criada_em timestamptz not null default now()
);
create index if not exists mensagens_lista on mensagens (situacao, criada_em desc);
create index if not exists mensagens_usuario on mensagens (usuario_id);
alter table mensagens enable row level security;

create table if not exists mensagens_prints (
  mensagem_id bigint not null references mensagens (id) on delete cascade,
  ordem smallint not null,
  foto bytea not null,
  primary key (mensagem_id, ordem)
);
alter table mensagens_prints enable row level security;

create table if not exists respostas (
  id bigint generated always as identity primary key,
  mensagem_id bigint not null references mensagens (id) on delete cascade,
  texto text not null check (char_length(texto) between 1 and 4000),
  criada_em timestamptz not null default now()
);
create index if not exists respostas_mensagem on respostas (mensagem_id);
alter table respostas enable row level security;

-- Só onde e quantas vezes algo quebrou. A mensagem do erro fica nos registros da Vercel, porque pode trazer dado de alguém.
create table if not exists erros (
  codigo text not null,
  rota text not null,
  vezes integer not null default 1,
  ultimo_em timestamptz not null default now(),
  primary key (codigo, rota)
);
alter table erros enable row level security;
