-- Admin couriers confirm website bank transfers from the courier app.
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
  select set_config('request.jwt.claims', json_build_object('sub', p_id, 'role', 'authenticated')::text, true);
$$;
select pg_temp.mk('11111111-1111-1111-1111-111111111111', 'ADMIN');
select pg_temp.mk('22222222-2222-2222-2222-222222222222', 'COURIER');  -- admin courier
select pg_temp.mk('33333333-3333-3333-3333-333333333333', 'COURIER');  -- plain courier

insert into public.factories (id, name, code_letter) values ('f0000000-0000-0000-0000-00000000000c', 'AdminCourierTest', 'Z');
insert into public.products (id, factory_id, name, unit_price, stock) values
  ('a0000000-0000-0000-0000-00000000000c', 'f0000000-0000-0000-0000-00000000000c', 'Элс', 29000, 10);

set local role authenticated;

-- Only an admin can make a courier an admin courier; a courier cannot do it for themselves.
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select throws_ok($$ select public.set_courier_confirms_transfers('22222222-2222-2222-2222-222222222222', true) $$, 'P0001', null, 'a courier cannot make themselves admin courier');
select throws_ok($$ update public.profiles set can_confirm_transfers = true where id = '22222222-2222-2222-2222-222222222222' $$, '42501', null, 'nor by updating the profile');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select lives_ok($$ select public.set_courier_confirms_transfers('22222222-2222-2222-2222-222222222222', true) $$, 'admin makes a courier admin courier');

reset role;
insert into shop.orders (id, contact_name, contact_phone, items, subtotal, payment_method, district, khoroo, address_line)
values ('b0000000-0000-0000-0000-0000000000c1', 'Тест', '99112233',
        '[{"product_id":"a0000000-0000-0000-0000-00000000000c","name":"Элс","unit_price":29000,"site_unit_price":29000,"quantity":1}]',
        29000, 'BANK_TRANSFER', 'СБД', '1-р хороо', '1-р байр');
create temp table t on commit drop as select shop.fulfil_order('b0000000-0000-0000-0000-0000000000c1') as d;
grant select on t to authenticated;

select is((select count(*)::int from public.notifications where type = 'TRANSFER_PENDING' and delivery_id = (select d from t) and recipient_id = '22222222-2222-2222-2222-222222222222'),
          1, 'the admin courier is told about the transfer order');
select is((select count(*)::int from public.notifications where type = 'TRANSFER_PENDING' and recipient_id = '33333333-3333-3333-3333-333333333333'),
          0, 'plain couriers are not');

set local role authenticated;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select throws_ok($$ select * from public.list_pending_transfers() $$, 'P0001', null, 'a plain courier cannot list pending transfers');
select throws_ok($$ select public.confirm_transfer((select d from t)) $$, 'P0001', null, 'nor confirm one');

select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select ok((select d from t) in (select id from public.list_pending_transfers()), 'the admin courier sees the pending transfer');
select lives_ok($$ select public.confirm_transfer((select d from t)) $$, 'and confirms it');
select ok((select d from t) not in (select id from public.list_pending_transfers()), 'it leaves the pending list');
select throws_ok($$ select public.confirm_transfer((select d from t)) $$, 'P0001', 'PAYMENT_ALREADY_RECORDED', 'it cannot be confirmed twice');

select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select ok((select d from t) in (select id from public.list_available_deliveries()), 'other couriers can now take it');

select * from finish();
rollback;
