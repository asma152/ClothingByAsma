create table if not exists public.customer_messages (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  phone text not null,
  email text,
  topic text not null check (topic in ('order', 'return', 'complaint', 'other')),
  order_reference text not null default '',
  message text not null,
  status text not null default 'new' check (status in ('new', 'in_progress', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists customer_messages_created_idx on public.customer_messages (created_at desc);
alter table public.customer_messages enable row level security;
revoke all on public.customer_messages from public, anon, authenticated;
grant insert on public.customer_messages to anon, authenticated;
grant select, update on public.customer_messages to authenticated;

drop policy if exists "visitors submit customer messages" on public.customer_messages;
create policy "visitors submit customer messages" on public.customer_messages
  for insert to anon, authenticated with check (
    status = 'new'
    and length(trim(customer_name)) between 2 and 100
    and length(trim(phone)) between 8 and 30
    and (email is null or length(email) <= 254)
    and length(trim(message)) between 10 and 3000
  );

drop policy if exists "admins manage customer messages" on public.customer_messages;
create policy "admins manage customer messages" on public.customer_messages
  for all to authenticated using (public.is_store_admin()) with check (public.is_store_admin());
