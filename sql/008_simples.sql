-- Data para chegar ao objetivo. `prazo_desde` e `prazo_de` guardam quando ela foi escolhida e quanto já havia, para saber se estão adiantados.
alter table objetivo add column if not exists prazo date;
alter table objetivo add column if not exists prazo_desde date;
alter table objetivo add column if not exists prazo_de integer;
-- Quem fechou a lista de primeiros passos sem terminar.
alter table usuarios add column if not exists passos_fechados boolean not null default false;
