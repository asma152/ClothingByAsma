-- Clothing by Asma: catalog, admin, checkout, quotes, and homepage content.
-- Additive and safe to apply to a project that already has the starter tables.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles
  add column if not exists role text not null default 'customer';

create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = pg_catalog, public, auth
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.create_customer_profile()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  insert into public.profiles (user_id, role)
  values (new.id, 'customer')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_store_profile on auth.users;
create trigger on_auth_user_created_store_profile
  after insert on auth.users
  for each row execute function public.create_customer_profile();

insert into public.profiles (user_id, role)
select id, 'customer' from auth.users
on conflict (user_id) do nothing;

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  note text not null default '',
  name_en text not null default '',
  note_en text not null default '',
  number text not null default '01',
  is_published boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid references public.collections(id) on delete set null,
  name text not null,
  slug text not null,
  description text not null default '',
  description_en text not null default '',
  price_tnd numeric(10,3),
  is_published boolean not null default false,
  is_customizable boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products
  add column if not exists collection_id uuid references public.collections(id) on delete set null,
  add column if not exists name text not null default '',
  add column if not exists slug text,
  add column if not exists description text not null default '',
  add column if not exists description_en text not null default '',
  add column if not exists price_tnd numeric(10,3),
  add column if not exists is_published boolean not null default false,
  add column if not exists is_customizable boolean not null default false,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.products'::regclass and conname = 'products_price_tnd_positive') then
    alter table public.products add constraint products_price_tnd_positive
      check (price_tnd is null or price_tnd > 0) not valid;
  end if;
end;
$$;

update public.products
set slug = trim(both '-' from regexp_replace(lower(coalesce(nullif(name, ''), 'hoodie')), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 8)
where slug is null or slug = '';

with ranked_slugs as (
  select id, slug, row_number() over (partition by slug order by created_at, id) as duplicate_number
  from public.products
)
update public.products p
set slug = p.slug || '-' || left(p.id::text, 8)
from ranked_slugs r
where p.id = r.id and r.duplicate_number > 1;

create unique index if not exists products_slug_unique on public.products (slug);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  stock integer not null default 0 check (stock >= 0),
  price_tnd numeric(10,3),
  created_at timestamptz not null default now()
);

alter table public.product_variants
  add column if not exists size text not null default 'M',
  add column if not exists color text not null default 'Noir',
  add column if not exists stock integer not null default 0,
  add column if not exists price_tnd numeric(10,3);

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.product_variants'::regclass and conname = 'product_variants_stock_nonnegative') then
    alter table public.product_variants add constraint product_variants_stock_nonnegative
      check (stock >= 0) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conrelid = 'public.product_variants'::regclass and conname = 'product_variants_price_tnd_positive') then
    alter table public.product_variants add constraint product_variants_price_tnd_positive
      check (price_tnd is null or price_tnd > 0) not valid;
  end if;
end;
$$;

create unique index if not exists product_variants_product_size_color_unique
  on public.product_variants (product_id, size, color);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  image_url text not null,
  storage_path text,
  alt_text text not null default '',
  position integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.product_images
  add column if not exists image_url text,
  add column if not exists storage_path text,
  add column if not exists alt_text text not null default '',
  add column if not exists position integer not null default 0;

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  announcement text not null default 'Créé en Tunisie · à porter à ta façon.',
  hero_eyebrow text not null default 'Streetwear tunisien · Collection 001',
  announcement_en text not null default 'Made in Tunisia · wear it your way.',
  hero_eyebrow_en text not null default 'Tunisian streetwear · Drop 001',
  hero_title text not null default 'YOUR STYLE. YOUR RULES.',
  hero_title_en text not null default 'YOUR STYLE. YOUR RULES.',
  hero_tagline text not null default 'Ton style. À ta façon.',
  hero_tagline_en text not null default 'Wear it your way.',
  hero_description text not null default 'Des hoodies et des T-shirts inspirés par ton style.',
  hero_description_en text not null default 'Hoodies, T-shirts and designs that tell your story.',
  primary_cta text not null default 'Découvrir la collection',
  primary_cta_en text not null default 'Explore the collection',
  custom_cta text not null default 'Personnaliser mon hoodie',
  custom_cta_en text not null default 'Make it your own',
  delivery_fee_tnd numeric(10,3) not null default 0 check (delivery_fee_tnd >= 0),
  delivery_fee_confirmed boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.collections
  add column if not exists slug text,
  add column if not exists name text not null default '',
  add column if not exists note text not null default '',
  add column if not exists name_en text not null default '',
  add column if not exists note_en text not null default '',
  add column if not exists number text not null default '01',
  add column if not exists is_published boolean not null default true,
  add column if not exists position integer not null default 0,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();

update public.collections
set slug = trim(both '-' from regexp_replace(lower(coalesce(nullif(name, ''), 'collection')), '[^a-z0-9]+', '-', 'g')) || '-' || left(id::text, 8)
where slug is null or slug = '';

create unique index if not exists collections_slug_unique on public.collections (slug);

alter table public.site_settings
  add column if not exists announcement text not null default 'Créé en Tunisie · à porter à ta façon.',
  add column if not exists hero_eyebrow text not null default 'Streetwear tunisien · Collection 001',
  add column if not exists hero_title text not null default 'YOUR STYLE. YOUR RULES.',
  add column if not exists hero_tagline text not null default 'Ton style. À ta façon.',
  add column if not exists hero_description text not null default 'Des hoodies et des T-shirts inspirés par ton style.',
  add column if not exists primary_cta text not null default 'Découvrir la collection',
  add column if not exists custom_cta text not null default 'Personnaliser mon hoodie',
  add column if not exists delivery_fee_tnd numeric(10,3) not null default 0,
  add column if not exists delivery_fee_confirmed boolean not null default false,
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists announcement_en text not null default 'Made in Tunisia · Wear it your way.',
  add column if not exists hero_eyebrow_en text not null default 'Tunisian streetwear · Drop 001',
  add column if not exists hero_title_en text not null default 'YOUR STYLE. YOUR RULES.',
  add column if not exists hero_tagline_en text not null default 'Wear it your way.',
  add column if not exists hero_description_en text not null default 'Hoodies, T-shirts and designs that tell your story.',
  add column if not exists primary_cta_en text not null default 'Explore the collection',
  add column if not exists custom_cta_en text not null default 'Make it your own';

do $$
begin
  if not exists (select 1 from pg_constraint where conrelid = 'public.site_settings'::regclass and conname = 'site_settings_delivery_fee_nonnegative') then
    alter table public.site_settings add constraint site_settings_delivery_fee_nonnegative
      check (delivery_fee_tnd >= 0) not valid;
  end if;
end;
$$;

insert into public.site_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  public_reference uuid not null default gen_random_uuid() unique,
  idempotency_key uuid unique,
  customer_name text not null,
  phone text not null,
  email text,
  governorate text not null,
  address text not null,
  customer_note text not null default '',
  payment_method text not null default 'cash_on_delivery' check (payment_method = 'cash_on_delivery'),
  status text not null default 'new' check (status in ('new', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled')),
  subtotal_tnd numeric(10,3) not null default 0,
  delivery_fee_tnd numeric(10,3) not null default 0,
  total_tnd numeric(10,3) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  unit_price_tnd numeric(10,3) not null,
  quantity integer not null check (quantity > 0),
  line_total_tnd numeric(10,3) not null,
  created_at timestamptz not null default now()
);

create table if not exists public.quote_requests (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  garment text not null,
  size text not null default '',
  color text not null default '',
  design jsonb not null default '{}'::jsonb,
  note text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists products_published_created_idx
  on public.products (is_published, created_at desc);
create index if not exists variants_product_stock_idx
  on public.product_variants (product_id, stock);
create index if not exists order_items_order_idx on public.order_items (order_id);
create index if not exists quote_requests_created_idx
  on public.quote_requests (created_at desc);

alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_images enable row level security;
alter table public.site_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.quote_requests enable row level security;

-- Replace any starter policies on these store-owned tables with the policies below.
do $$
declare
  old_policy record;
begin
  for old_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = any (array[
        'profiles', 'collections', 'products', 'product_variants', 'product_images',
        'site_settings', 'orders', 'order_items', 'quote_requests'
      ])
  loop
    execute format('drop policy %I on %I.%I', old_policy.policyname, old_policy.schemaname, old_policy.tablename);
  end loop;
end;
$$;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles
  for select to authenticated using (user_id = auth.uid() or public.is_store_admin());
drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles
  for update to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "published collections are public" on public.collections;
create policy "published collections are public" on public.collections
  for select to anon, authenticated using (is_published or public.is_store_admin());
drop policy if exists "admins manage collections" on public.collections;
create policy "admins manage collections" on public.collections
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "published products are public" on public.products;
create policy "published products are public" on public.products
  for select to anon, authenticated using (is_published or public.is_store_admin());
drop policy if exists "admins manage products" on public.products;
create policy "admins manage products" on public.products
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "published variants are public" on public.product_variants;
create policy "published variants are public" on public.product_variants
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.is_published)
    or public.is_store_admin()
  );
drop policy if exists "admins manage variants" on public.product_variants;
create policy "admins manage variants" on public.product_variants
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "published images are public" on public.product_images;
create policy "published images are public" on public.product_images
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_id and p.is_published)
    or public.is_store_admin()
  );
drop policy if exists "admins manage images" on public.product_images;
create policy "admins manage images" on public.product_images
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "homepage settings are public" on public.site_settings;
create policy "homepage settings are public" on public.site_settings
  for select to anon, authenticated using (true);
drop policy if exists "admins manage homepage settings" on public.site_settings;
create policy "admins manage homepage settings" on public.site_settings
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

drop policy if exists "admins read orders" on public.orders;
create policy "admins read orders" on public.orders
  for select to authenticated using (public.is_store_admin());
drop policy if exists "admins update orders" on public.orders;
drop policy if exists "admins read order items" on public.order_items;
create policy "admins read order items" on public.order_items
  for select to authenticated using (public.is_store_admin());

drop policy if exists "visitors submit quotes" on public.quote_requests;
create policy "visitors submit quotes" on public.quote_requests
  for insert to anon, authenticated with check (
    status = 'new'
    and length(trim(customer_name)) between 2 and 100
    and length(trim(phone)) between 8 and 30
    and length(trim(garment)) between 2 and 100
    and length(note) <= 2000
  );
drop policy if exists "admins read and manage quotes" on public.quote_requests;
create policy "admins read and manage quotes" on public.quote_requests
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read product images" on storage.objects;
create policy "public read product images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'product-images');
drop policy if exists "admins upload product images" on storage.objects;
create policy "admins upload product images" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_store_admin());
drop policy if exists "admins update product images" on storage.objects;
create policy "admins update product images" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_store_admin())
  with check (bucket_id = 'product-images' and public.is_store_admin());
drop policy if exists "admins delete product images" on storage.objects;
create policy "admins delete product images" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_store_admin());

drop policy if exists "store image insert boundary" on storage.objects;
create policy "store image insert boundary" on storage.objects as restrictive
  for insert to anon, authenticated with check (bucket_id <> 'product-images' or public.is_store_admin());
drop policy if exists "store image update boundary" on storage.objects;
create policy "store image update boundary" on storage.objects as restrictive
  for update to anon, authenticated
  using (bucket_id <> 'product-images' or public.is_store_admin())
  with check (bucket_id <> 'product-images' or public.is_store_admin());
drop policy if exists "store image delete boundary" on storage.objects;
create policy "store image delete boundary" on storage.objects as restrictive
  for delete to anon, authenticated using (bucket_id <> 'product-images' or public.is_store_admin());

create or replace function public.place_order(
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
  v_order_id uuid;
  v_reference uuid;
  v_item jsonb;
  v_variant record;
  v_quantity integer;
  v_subtotal numeric(10,3) := 0;
  v_delivery numeric(10,3);
  v_name text;
  v_phone text;
  v_governorate text;
  v_address text;
  v_email text;
  v_note text;
  v_existing_total numeric(10,3);
  v_delivery_configured boolean;
begin
  if p_idempotency_key is null then
    raise exception 'Cle de commande manquante.' using errcode = '22023';
  end if;

  if coalesce(jsonb_typeof(p_items), '') <> 'array' then
    raise exception 'Panier invalide.' using errcode = '22023';
  end if;

  v_name := trim(coalesce(p_customer->>'name', ''));
  v_phone := trim(coalesce(p_customer->>'phone', ''));
  v_governorate := trim(coalesce(p_customer->>'governorate', ''));
  v_address := trim(coalesce(p_customer->>'address', ''));
  v_email := nullif(trim(coalesce(p_customer->>'email', '')), '');
  v_note := left(trim(coalesce(p_customer->>'note', '')), 1000);

  if length(v_name) not between 2 and 100
     or v_phone !~ '^\+?[0-9 ()-]{8,20}$'
     or length(v_governorate) not between 2 and 80
     or length(v_address) not between 5 and 500
     or (v_email is not null and length(v_email) > 254) then
    raise exception 'Informations de livraison invalides.' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) < 1
     or jsonb_array_length(p_items) > 30 then
    raise exception 'Panier invalide.' using errcode = '22023';
  end if;

  insert into public.orders (
    idempotency_key, customer_name, phone, email, governorate, address, customer_note
  ) values (
    p_idempotency_key, v_name, v_phone, v_email, v_governorate, v_address, v_note
  ) on conflict (idempotency_key) do nothing
  returning id, public_reference into v_order_id, v_reference;

  if v_order_id is null then
    select id, public_reference, total_tnd into v_order_id, v_reference, v_existing_total
    from public.orders where idempotency_key = p_idempotency_key;
    return jsonb_build_object('id', v_order_id, 'reference', v_reference, 'total_tnd', v_existing_total, 'duplicate', true);
  end if;

  for v_item in
    select value
    from jsonb_array_elements(p_items)
    order by value->>'variantId'
  loop
    begin
      v_quantity := (v_item->>'quantity')::integer;
    exception when others then
      raise exception 'Quantite invalide.' using errcode = '22023';
    end;

    if v_quantity < 1 or v_quantity > 20 then
      raise exception 'Quantite invalide.' using errcode = '22023';
    end if;

    select pv.id, pv.product_id, pv.size, pv.color, pv.stock,
           coalesce(pv.price_tnd, p.price_tnd) as unit_price,
           p.name as product_name
    into v_variant
    from public.product_variants pv
    join public.products p on p.id = pv.product_id
    where pv.id = (v_item->>'variantId')::uuid and p.is_published = true
    for update of pv;

    if not found then
      raise exception 'Un article n’est plus disponible dans cette quantite.' using errcode = '23514';
    end if;

    if v_variant.stock < v_quantity or v_variant.unit_price is null then
      raise exception 'Un article n’est plus disponible dans cette quantite.' using errcode = '23514';
    end if;

    update public.product_variants
    set stock = stock - v_quantity
    where id = v_variant.id and stock >= v_quantity;

    if not found then
      raise exception 'Le stock vient de changer. Actualisez le panier.' using errcode = '23514';
    end if;

    v_subtotal := v_subtotal + v_variant.unit_price * v_quantity;
    insert into public.order_items (
      order_id, product_id, variant_id, product_name, size, color,
      unit_price_tnd, quantity, line_total_tnd
    ) values (
      v_order_id, v_variant.product_id, v_variant.id, v_variant.product_name,
      v_variant.size, v_variant.color, v_variant.unit_price,
      v_quantity, v_variant.unit_price * v_quantity
    );
  end loop;

  select delivery_fee_tnd, delivery_fee_confirmed
  into v_delivery, v_delivery_configured
  from public.site_settings where id = 1;
  if not coalesce(v_delivery_configured, false) then
    raise exception 'Delivery fee must be configured before accepting orders.' using errcode = '55000';
  end if;
  v_delivery := coalesce(v_delivery, 0.000);

  update public.orders
  set subtotal_tnd = v_subtotal,
      delivery_fee_tnd = v_delivery,
      total_tnd = v_subtotal + v_delivery,
      updated_at = now()
  where id = v_order_id;

  return jsonb_build_object(
    'id', v_order_id,
    'reference', v_reference,
    'subtotal_tnd', v_subtotal,
    'delivery_fee_tnd', v_delivery,
    'total_tnd', v_subtotal + v_delivery
  );
end;
$$;

revoke all on function public.place_order(jsonb, jsonb, uuid) from public;
grant execute on function public.place_order(jsonb, jsonb, uuid) to anon, authenticated;

create or replace function public.admin_update_order_status(p_order_id uuid, p_status text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public, auth
as $$
declare
  v_current_status text;
begin
  if not public.is_store_admin() then
    raise exception 'Admin role required.' using errcode = '42501';
  end if;

  select status into v_current_status
  from public.orders
  where id = p_order_id
  for update;

  if not found then return false; end if;
  if p_status = v_current_status then return true; end if;

  if not (
    (v_current_status = 'new' and p_status in ('confirmed', 'cancelled'))
    or (v_current_status = 'confirmed' and p_status in ('preparing', 'cancelled'))
    or (v_current_status = 'preparing' and p_status in ('shipped', 'cancelled'))
    or (v_current_status = 'shipped' and p_status = 'delivered')
  ) then
    raise exception 'Invalid order status transition.' using errcode = '22023';
  end if;

  if p_status = 'cancelled' then
    update public.product_variants pv
    set stock = pv.stock + oi.quantity
    from (
      select variant_id, sum(quantity)::integer as quantity
      from public.order_items
      where order_id = p_order_id and variant_id is not null
      group by variant_id
    ) oi
    where oi.variant_id = pv.id;
  end if;

  update public.orders
  set status = p_status, updated_at = now()
  where id = p_order_id;
  return true;
end;
$$;

revoke all on function public.admin_update_order_status(uuid, text) from public;
grant execute on function public.admin_update_order_status(uuid, text) to authenticated;

revoke all on public.profiles, public.products, public.product_variants, public.product_images,
  public.collections, public.site_settings, public.orders, public.order_items, public.quote_requests
  from public, anon, authenticated;
grant select on public.products, public.product_variants, public.product_images,
  public.collections, public.site_settings to anon, authenticated;
grant insert, update, delete on public.products, public.product_variants,
  public.product_images, public.collections, public.site_settings to authenticated;
grant select, update on public.profiles to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant insert on public.quote_requests to anon, authenticated;
grant select, update, delete on public.quote_requests to authenticated;

