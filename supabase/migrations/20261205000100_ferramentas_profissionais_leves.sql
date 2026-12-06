create table public.qf_tools_records (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
 tipo text not null check (tipo in ('checklist','gasto','lembrete')),
 titulo text not null check (length(btrim(titulo)) between 1 and 100),
 detalhes text not null default '' check (length(detalhes) <= 180),
 valor integer check (valor is null or valor between 1 and 10000000),
 data date, horario time, concluido boolean not null default false,
 criado_em timestamptz not null default now(),
 constraint qf_tools_records_fields check (
 (tipo='checklist' and valor is null and data is null and horario is null) or
 (tipo='gasto' and valor is not null and data is not null and horario is null and concluido=false) or
 (tipo='lembrete' and valor is null and data is not null and horario is not null and concluido=false)
 ));
create index qf_tools_records_owner_tipo_created_idx on public.qf_tools_records(owner_id,tipo,criado_em desc);
alter table public.qf_tools_records enable row level security;
revoke all on table public.qf_tools_records from public,anon,authenticated;
grant select on public.qf_tools_records to authenticated;
grant insert (tipo,titulo,detalhes,valor,data,horario,concluido) on public.qf_tools_records to authenticated;
grant update (concluido) on public.qf_tools_records to authenticated;
grant delete on public.qf_tools_records to authenticated;
create policy own_data on public.qf_tools_records for all to authenticated
using(owner_id=(select auth.uid()) and qf_tools_private.is_professional(owner_id))
with check(owner_id=(select auth.uid()) and qf_tools_private.is_professional(owner_id));
