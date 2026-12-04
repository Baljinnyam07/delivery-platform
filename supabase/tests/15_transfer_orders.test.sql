-- Website bank-transfer orders stay hidden from couriers until an admin records the payment.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

create function pg_temp.mk(p_id uuid, p_role text) returns void language sql as $$
  insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
          p_id::text || '@test.local', jsonb_build_object('role', p_role),
          jsonb_build_object('full_name', p_role || ' test'));
$$;
create function pg_temp.as_user(p_id uuid) returns void language sql as $$
  select set_config('request.jwt.claims',
                    json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
select pg_temp.mk('11111111-1111-1111-1111-111111111111', 'ADMIN');
select pg_temp.mk('22222222-2222-2222-2222-222222222222', 'COURIER');

insert into public.factories (id, name, code_letter) values ('f0000000-0000-0000-0000-00000000000b', 'TransferTest', 'Q');
insert into public.products (id, factory_id, name, unit_price, stock) values
  ('a0000000-0000-0000-0000-00000000000b', 'f0000000-0000-0000-0000-00000000000b', 'Элс', 29000, 10);
insert into shop.orders (id, contact_name, contact_phone, items, subtotal, payment_method, district, khoroo, address_line)
select id::uuid, 'Тест', '99112233',
       '[{"product_id":"a0000000-0000-0000-0000-00000000000b","name":"Элс","unit_price":29000,"site_unit_price":29000,"quantity":1}]',
       29000, m::shop.pay_method, 'СБД', '1-р хороо', '1-р байр'
from (values ('b0000000-0000-0000-0000-0000000000b1', 'BANK_TRANSFER'), ('b0000000-0000-0000-0000-0000000000b2', 'COD')) v(id, m);

create temp table t on commit drop as
  select shop.fulfil_order('b0000000-0000-0000-0000-0000000000b1') as transfer, shop.fulfil_order('b0000000-0000-0000-0000-0000000000b2') as cod;
grant select on t to authenticated;

create function pg_temp.notified(p_id uuid) returns integer language sql security definer as $$
  select count(*)::int from public.notifications n join public.deliveries d on n.title = 'Шинэ хүргэлт: ' || d.code
  where d.id = p_id and n.recipient_id = '22222222-2222-2222-2222-222222222222';
$$;

select is(pg_temp.notified((select transfer from t)), 0, 'transfer order: couriers are not notified yet');
select is(pg_temp.notified((select cod from t)), 1, 'other orders notify couriers as before');

set local role authenticated;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select ok((select transfer from t) not in (select id from public.list_available_deliveries()), 'courier cannot see the unpaid transfer order');
select ok((select cod from t) in (select id from public.list_available_deliveries()), 'courier sees other orders');
select throws_ok($$ select public.claim_delivery((select transfer from t)) $$, 'P0001', null, 'courier cannot claim it either');

select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select ok(exists (select 1 from public.deliveries where id = (select transfer from t)), 'admin sees it');
select lives_ok($$ select public.record_payment((select transfer from t), 'BANK_TRANSFER', (select amount_due from public.deliveries where id = (select transfer from t))) $$, 'admin confirms the transfer');
select is(pg_temp.notified((select transfer from t)), 1, 'couriers are notified once it is paid');

select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select ok((select transfer from t) in (select id from public.list_available_deliveries()), 'courier sees it once paid');

select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.void_payment((select id from public.payment_records where delivery_id = (select transfer from t)), 'буруу бүртгэсэн');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select ok((select transfer from t) not in (select id from public.list_available_deliveries()), 'voiding the payment hides it again');

select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.record_payment((select transfer from t), 'BANK_TRANSFER', (select amount_due from public.deliveries where id = (select transfer from t)));
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select lives_ok($$ select public.claim_delivery((select transfer from t)) $$, 'courier can claim it once paid');
reset role;
select is((select payment_state::text from shop.orders where id = 'b0000000-0000-0000-0000-0000000000b1'), 'PAID', 'the website order is paid too');

select * from finish();
rollback;
