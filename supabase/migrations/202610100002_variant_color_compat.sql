-- Keep the current `color` field and the legacy required `color_name` field
-- compatible while existing catalog data and clients are migrated.
alter table public.product_variants
  add column if not exists color text not null default 'Noir',
  add column if not exists color_name text;

update public.product_variants
set color = coalesce(nullif(color_name, ''), nullif(color, ''), 'Noir'),
    color_name = coalesce(nullif(color_name, ''), nullif(color, ''), 'Noir');

alter table public.product_variants
  alter column color_name set default 'Noir',
  alter column color_name set not null;

create or replace function public.sync_product_variant_color_names()
returns trigger
language plpgsql
set search_path = pg_catalog, public
as $$
begin
  if tg_op = 'UPDATE' then
    if new.color is distinct from old.color then
      new.color_name := new.color;
    elsif new.color_name is distinct from old.color_name then
      new.color := new.color_name;
    end if;
  else
    new.color := coalesce(nullif(new.color, ''), nullif(new.color_name, ''), 'Noir');
    new.color_name := new.color;
  end if;

  return new;
end;
$$;

drop trigger if exists sync_product_variant_color_names on public.product_variants;
create trigger sync_product_variant_color_names
  before insert or update of color, color_name on public.product_variants
  for each row execute function public.sync_product_variant_color_names();
