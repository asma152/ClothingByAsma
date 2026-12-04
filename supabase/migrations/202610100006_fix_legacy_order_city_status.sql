-- Existing starter orders require a city and still default to "pending".
-- The storefront sends a governorate and expects new orders to start as "new".
alter table public.orders
  add column if not exists city text not null default '';

update public.orders
set city = coalesce(nullif(trim(governorate), ''), 'Tunisie')
where city is null or trim(city) = '';

alter table public.orders
  alter column city set default '',
  alter column status set default 'new';

create or replace function public.fill_order_city_from_governorate()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if new.city is null or trim(new.city) = '' then
    new.city := coalesce(nullif(trim(new.governorate), ''), 'Tunisie');
  end if;
  return new;
end;
$$;

drop trigger if exists fill_order_city_from_governorate on public.orders;
create trigger fill_order_city_from_governorate
  before insert or update of city, governorate on public.orders
  for each row execute function public.fill_order_city_from_governorate();

do $$
declare
  status_constraint record;
begin
  for status_constraint in
    select conname
    from pg_constraint
    where conrelid = 'public.orders'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%status%'
  loop
    execute format('alter table public.orders drop constraint %I', status_constraint.conname);
  end loop;
end;
$$;

update public.orders
set status = case lower(status)
  when 'pending' then 'new'
  when 'processing' then 'preparing'
  when 'complete' then 'delivered'
  when 'completed' then 'delivered'
  when 'canceled' then 'cancelled'
  else status
end
where lower(status) in ('pending', 'processing', 'complete', 'completed', 'canceled');
