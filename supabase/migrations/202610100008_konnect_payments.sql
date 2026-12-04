alter table public.orders
  add column if not exists payment_status text not null default 'not_required',
  add column if not exists payment_reference text,
  add column if not exists payment_url text,
  add column if not exists payment_expires_at timestamptz,
  add column if not exists payment_paid_at timestamptz;

alter table public.orders
  drop constraint if exists orders_payment_method_check;

alter table public.orders
  add constraint orders_payment_method_check
  check (payment_method in ('cash_on_delivery', 'konnect'));

alter table public.orders
  add constraint orders_payment_status_check
  check (payment_status in ('not_required', 'pending', 'paid', 'failed'));

create unique index if not exists orders_payment_reference_unique
  on public.orders (payment_reference)
  where payment_reference is not null;

create or replace function public.place_konnect_order(
  p_customer jsonb,
  p_items jsonb,
  p_idempotency_key uuid
)
returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_result jsonb;
  v_order_id uuid;
begin
  v_result := public.place_order(p_customer, p_items, p_idempotency_key);
  v_order_id := (v_result->>'id')::uuid;

  update public.orders
  set payment_method = 'konnect',
      payment_status = 'pending',
      payment_expires_at = now() + interval '30 minutes',
      updated_at = now()
  where id = v_order_id
    and payment_status = 'not_required';

  return v_result;
end;
$$;

revoke all on function public.place_konnect_order(jsonb, jsonb, uuid) from public;
grant execute on function public.place_konnect_order(jsonb, jsonb, uuid) to anon, authenticated;

create or replace function public.release_konnect_order(p_order_id uuid)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_status text;
  v_payment_status text;
begin
  select status, payment_status
  into v_status, v_payment_status
  from public.orders
  where id = p_order_id and payment_method = 'konnect'
  for update;

  if not found then return false; end if;
  if v_payment_status = 'failed' then return true; end if;
  if v_payment_status <> 'pending' or v_status <> 'new' then return false; end if;

  update public.orders
  set status = 'cancelled',
      payment_status = 'failed',
      updated_at = now()
  where id = p_order_id;

  update public.product_variants pv
  set stock = pv.stock + oi.quantity
  from (
    select variant_id, sum(quantity)::integer as quantity
    from public.order_items
    where order_id = p_order_id and variant_id is not null
    group by variant_id
  ) oi
  where oi.variant_id = pv.id;

  return true;
end;
$$;

revoke all on function public.release_konnect_order(uuid) from public, anon, authenticated;
grant execute on function public.release_konnect_order(uuid) to service_role;

create or replace function public.guard_konnect_order_status()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if old.payment_method = 'konnect'
     and old.payment_status = 'pending'
     and new.status = 'cancelled' then
    new.payment_status := 'failed';
  elsif new.payment_method = 'konnect'
        and new.payment_status <> 'paid'
        and new.status not in ('new', 'cancelled') then
    raise exception 'Online payment must be confirmed before fulfillment.' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_konnect_order_status on public.orders;
create trigger guard_konnect_order_status
  before update of status on public.orders
  for each row execute function public.guard_konnect_order_status();

revoke all on function public.guard_konnect_order_status() from public, anon, authenticated;
