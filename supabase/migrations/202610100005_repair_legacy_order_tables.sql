-- Complete pre-existing starter order tables so the secure checkout RPC can use them.
alter table public.orders
  add column if not exists public_reference uuid default gen_random_uuid(),
  add column if not exists idempotency_key uuid,
  add column if not exists customer_note text not null default '';

update public.orders
set public_reference = gen_random_uuid()
where public_reference is null;

alter table public.orders
  alter column public_reference set default gen_random_uuid(),
  alter column public_reference set not null;

create unique index if not exists orders_public_reference_unique
  on public.orders (public_reference);
create unique index if not exists orders_idempotency_key_unique
  on public.orders (idempotency_key);

alter table public.order_items
  add column if not exists color text not null default '',
  add column if not exists line_total_tnd numeric(10,3) not null default 0;

update public.order_items oi
set color = coalesce(nullif(pv.color, ''), '')
from public.product_variants pv
where oi.variant_id = pv.id
  and oi.color = '';

update public.order_items
set line_total_tnd = unit_price_tnd * quantity
where line_total_tnd = 0;
