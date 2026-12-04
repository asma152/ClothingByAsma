begin;

select plan(11);

-- Prepare a draft as the migration owner. Public visitors must not see it.
insert into public.products (name, slug, description, price_tnd, is_published)
values ('Security test draft', 'security-test-draft', '', 1.000, false)
on conflict (slug) do nothing;

set local role anon;

select is(public.is_store_admin(), false, 'anonymous requests never have admin privileges');
select is(
  (select count(*)::integer from public.products where slug = 'security-test-draft'),
  0,
  'anonymous visitors cannot read draft products'
);
select throws_ok(
  $$insert into public.products (name, slug, is_published) values ('Injected', 'security-test-injected', true)$$,
  '42501', null,
  'anonymous visitors cannot create products'
);
select throws_ok(
  $$select * from public.orders limit 1$$,
  '42501', null,
  'anonymous visitors cannot read customer orders'
);
select throws_ok(
  $$select * from public.quote_requests limit 1$$,
  '42501', null,
  'anonymous visitors cannot read quote request contact details'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name) values ('product-images', 'security-test/anonymous.png')$$,
  '42501', null,
  'anonymous visitors cannot upload product images'
);
select throws_ok(
  $$select public.place_order(
    '{"name":"Test Customer","phone":"+216 20123456","governorate":"Tunis","address":"Test street 12"}'::jsonb,
    '[{"variantId":"00000000-0000-4000-8000-000000000001","quantity":1}]'::jsonb,
    '00000000-0000-4000-8000-000000000002'::uuid
  )$$,
  '23514', null,
  'checkout rejects a fake or unavailable variant and rolls back the order'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000003', true);
select is(public.is_store_admin(), false, 'a signed-in customer is not an admin by default');
select throws_ok(
  $$insert into public.products (name, slug, is_published) values ('Injected customer product', 'security-test-customer-injected', true)$$,
  '42501', null,
  'a signed-in customer cannot create products'
);
select throws_ok(
  $$select public.admin_update_order_status('00000000-0000-4000-8000-000000000004'::uuid, 'cancelled')$$,
  '42501', null,
  'a signed-in customer cannot change order status'
);
select throws_ok(
  $$update public.orders set status = 'delivered'$$,
  '42501', null,
  'order status updates must use the admin-checked stock-restoring function'
);

select * from finish();
rollback;
