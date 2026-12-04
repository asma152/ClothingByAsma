-- A deployment must not accept orders using the example 7 DT delivery fee
-- until the shop owner has checked and confirmed its real delivery price.
alter table public.site_settings
  alter column delivery_fee_confirmed set default false;

update public.site_settings
set delivery_fee_confirmed = false,
    updated_at = now()
where id = 1;