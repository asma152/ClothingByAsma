-- Confirm the Tunisian delivery fee at 7 DT for the storefront and order RPC.
alter table public.site_settings
  alter column delivery_fee_tnd set default 7,
  alter column delivery_fee_confirmed set default true;

insert into public.site_settings (id, delivery_fee_tnd, delivery_fee_confirmed)
values (1, 7, true)
on conflict (id) do update set
  delivery_fee_tnd = 7,
  delivery_fee_confirmed = true,
  updated_at = now();
