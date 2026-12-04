create table if not exists public.order_status_history (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  from_status text,
  to_status text not null check (to_status in ('new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
  changed_at timestamptz not null default now(),
  changed_by uuid references auth.users(id) on delete set null
);

create index if not exists order_status_history_order_time_idx
  on public.order_status_history (order_id, changed_at);

alter table public.order_status_history enable row level security;
revoke all on public.order_status_history from public, anon, authenticated;
grant select on public.order_status_history to authenticated;

drop policy if exists "admins read order status history" on public.order_status_history;
create policy "admins read order status history" on public.order_status_history
  for select to authenticated using (public.is_store_admin());

create or replace function public.record_order_status_history()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history (order_id, from_status, to_status, changed_at, changed_by)
    values (new.id, null, new.status, new.created_at, auth.uid());
  elsif new.status is distinct from old.status then
    insert into public.order_status_history (order_id, from_status, to_status, changed_at, changed_by)
    values (new.id, old.status, new.status, now(), auth.uid());
  end if;
  return new;
end;
$$;

revoke all on function public.record_order_status_history() from public, anon, authenticated;

drop trigger if exists record_order_status_history on public.orders;
create trigger record_order_status_history
  after insert or update of status on public.orders
  for each row execute function public.record_order_status_history();

insert into public.order_status_history (order_id, from_status, to_status, changed_at)
select id, null, status, coalesce(updated_at, created_at)
from public.orders o
where not exists (
  select 1 from public.order_status_history h where h.order_id = o.id
);
