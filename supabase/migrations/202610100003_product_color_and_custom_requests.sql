-- Associate product photos with a color and let customers privately attach
-- reference artwork to a customization request.
alter table public.product_images
  add column if not exists color text;

alter table public.quote_requests
  add column if not exists reference_image_path text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'quote-references',
  'quote-references',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "customers upload quote references" on storage.objects;
create policy "customers upload quote references" on storage.objects
  for insert to anon, authenticated
  with check (
    bucket_id = 'quote-references'
    and storage.extension(name) in ('jpg', 'jpeg', 'png', 'webp')
  );

drop policy if exists "admins read quote references" on storage.objects;
create policy "admins read quote references" on storage.objects
  for select to authenticated
  using (bucket_id = 'quote-references' and public.is_store_admin());

drop policy if exists "admins delete quote references" on storage.objects;
create policy "admins delete quote references" on storage.objects
  for delete to authenticated
  using (bucket_id = 'quote-references' and public.is_store_admin());
