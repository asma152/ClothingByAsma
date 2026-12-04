-- A deleted variant cannot be referenced by its own deletion history row.
-- Keep the descriptive snapshot and clear its foreign keys when recording a delete.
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
      null,
      case
        when exists (select 1 from public.products where id = old.product_id) then old.product_id
        else null
      end,
      coalesce(v_product_name, 'Produit supprimé'), old.size, old.color,
      old.stock, null, 'deleted', auth.uid()
    );
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.record_product_variant_stock_history() from public, anon, authenticated;
