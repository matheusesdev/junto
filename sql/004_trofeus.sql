-- Troféus que a pessoa já ergueu. O que ela ganhou é calculado das bolinhas; aqui fica só o que já foi comemorado.
create table if not exists trofeus (
  usuario_id smallint not null references usuarios (id) on delete cascade,
  chave text not null,
  visto_em timestamptz not null default now(),
  primary key (usuario_id, chave)
);
