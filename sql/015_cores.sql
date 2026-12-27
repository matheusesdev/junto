-- A cor que cada pessoa escolheu para as bolinhas dela e para a aparência do Juntô. Vazio: a cor de sempre.
-- A lista de cores fica em src/lib/cores.ts; um nome que ela não conhece vale como vazio.
alter table usuarios add column if not exists cor text check (cor ~ '^[a-z]{3,12}$');
-- Os dois do casal nunca têm a mesma: as bolinhas se confundiriam no pote.
create unique index if not exists usuarios_cor_do_casal on usuarios (casal_id, cor) where cor is not null;
