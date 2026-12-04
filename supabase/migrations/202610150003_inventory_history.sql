create table if not exists public.product_variant_stock_history (
  id bigint generated always as identity primary key,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  old_stock integer,
  new_stock integer,
  change_type text not null check (change_type in ('baseline', 'created', 'updated', 'deleted')),
  changed_by uuid references auth.users(id) on delete set null,
  changed_at timestamptz not null default now(),
  check (old_stock is null or old_stock >= 0),
  check (new_stock is null or new_stock >= 0)
);

create index if not exists product_variant_stock_history_variant_time_idx
  on public.product_variant_stock_history (variant_id, changed_at desc);
create index if not exists product_variant_stock_history_time_idx
  on public.product_variant_stock_history (changed_at desc);

alter table public.product_variant_stock_history enable row level security;
revoke all on public.product_variant_stock_history from public, anon, authenticated;
grant select on public.product_variant_stock_history to authenticated;

drop policy if exists "admins read stock history" on public.product_variant_stock_history;
create policy "admins read stock history" on public.product_variant_stock_history
  for select to authenticated using (public.is_store_admin());

create or replace function public.record_product_variant_stock_history()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_product_name text;
begin
  if tg_op = 'INSERT' then
    select name into v_product_name from public.products where id = new.product_id;
    insert into public.product_variant_stock_history (
      variant_id, product_id, product_name, size, color,
      old_stock, new_stock, change_type, changed_by
    ) values (
      new.id, new.product_id, coalesce(v_product_name, 'Produit supprimé'), new.size, new.color,
      null, new.stock, 'created', auth.uid()
    );
    return new;
  elsif tg_op = 'UPDATE' and old.stock is distinct from new.stock then
    select name into v_product_name from public.products where id = new.product_id;
    insert into public.product_variant_stock_history (
      variant_id, product_id, product_name, size, color,
      old_stock, new_stock, change_type, changed_by
    ) values (
      new.id, new.product_id, coalesce(v_product_name, 'Produit supprimé'), new.size, new.color,
      old.stock, new.stock, 'updated', auth.uid()
    );
    return new;
  elsif tg_op = 'DELETE' then
    select name into v_product_name from public.products where id = old.product_id;
    insert into public.product_variant_stock_history (
      variant_id, product_id, product_name, size, color,
      old_stock, new_stock, change_type, changed_by
    ) values (
      old.id, old.product_id, coalesce(v_product_name, 'Produit supprimé'), old.size, old.color,
      old.stock, null, 'deleted', auth.uid()
    );
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.record_product_variant_stock_history() from public, anon, authenticated;

drop trigger if exists record_product_variant_stock_history on public.product_variants;
create trigger record_product_variant_stock_history
  after insert or update of stock or delete on public.product_variants
  for each row execute function public.record_product_variant_stock_history();

insert into public.product_variant_stock_history (
  variant_id, product_id, product_name, size, color,
  old_stock, new_stock, change_type
)
select pv.id, pv.product_id, p.name, pv.size, pv.color,
       null, pv.stock, 'baseline'
from public.product_variants pv
join public.products p on p.id = pv.product_id
where not exists (
  select 1 from public.product_variant_stock_history h where h.variant_id = pv.id
);
