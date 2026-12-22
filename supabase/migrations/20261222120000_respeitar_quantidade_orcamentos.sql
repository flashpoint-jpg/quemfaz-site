-- O pedido tradicional gravava sempre 4 orçamentos. Passa a valer a escolha do cliente (1 a 4; sem escolha, 4).
do $mig$
declare d text; novo text;
begin
  d:=pg_get_functiondef('public.qf_publicar_atendimento(jsonb,jsonb)'::regprocedure);
  novo:=replace(d,$a$then 1 else 4 end$a$,$b$then 1 when a->>'max_orcamentos' in ('1','2','3','4') then (a->>'max_orcamentos')::integer else 4 end$b$);
  if novo=d then raise exception 'qf_publicar_atendimento: trecho nao encontrado'; end if;
  execute novo;
  d:=pg_get_functiondef('private.qf_atendimento_guard()'::regprocedure);
  novo:=replace(d,$a$new.max_orcamentos:=4;$a$,$b$new.max_orcamentos:=least(greatest(coalesce(new.max_orcamentos,4),1),4);$b$);
  if novo=d then raise exception 'qf_atendimento_guard: trecho nao encontrado'; end if;
  execute novo;
end $mig$;
