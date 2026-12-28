-- "Tem novidade?" é o pedido mais repetido do Juntô, e o banco gastava oito vezes mais planejando a pergunta do que respondendo.
-- Dentro de uma função em plpgsql, cada conexão planeja uma vez só e reaproveita, mesmo atrás da fila de conexões do Supabase.
-- `set search_path` prende a função ao esquema em que ela foi criada.
create or replace function versao_do_casal(do_casal integer) returns text language plpgsql stable set search_path from current as $$
declare
  p1 integer;
  p2 integer;
begin
  -- Os dois do casal, achados uma vez só. Sem par, `p2` fica vazio e não casa com nada.
  select min(id), nullif(max(id), min(id)) into p1, p2 from usuarios where casal_id = do_casal;
  return (
    select concat_ws('-',
              (select concat(count(*), string_agg(cor, '.' order by lado)) from usuarios where casal_id = do_casal), (select coalesce(max(id), 0) from cartelas where usuario_id in (p1, p2)),
              (select concat(coalesce(max(id), 0), '-', count(vista_em)) from provocacoes where de in (p1, p2)),
              (select extract(epoch from mudado_em) from objetivo where casal_id = do_casal), (select extract(epoch from max(mudada_em)) from apostas where casal_id = do_casal),
              (select concat(count(*), '.', max(id)) from retiradas where usuario_id in (p1, p2)), (select coalesce(max(id), 0) from conferencias where usuario_id in (p1, p2)),
              (select concat(count(*), '.', extract(epoch from max(mudado_em))) from marcos where casal_id = do_casal),
              (select concat(count(*), '.', max(id)) from rendimentos where usuario_id in (p1, p2)),
              (select concat(count(*), '.', count(aberto_em), '.', extract(epoch from max(mudado_em))) from bilhetes where de in (p1, p2)),
              (select concat(count(*), '.', extract(epoch from max(mudado_em))) from meses_em_dupla where casal_id = do_casal),
              count(*), sum(valor), extract(epoch from max(marcada_em)),
              to_char(now() at time zone 'America/Sao_Paulo', 'YYYYMMDD'))
       from bolinhas where marcada_em is not null and cartela_id in (select id from cartelas where usuario_id in (p1, p2)));
end $$;
