-- =============================================================
-- NEKO shop: website order → delivery integration
-- =============================================================
begin;
select plan(13);

-- Fixture: Neko factory + products (independent of seeds)
insert into public.factories (id, name, code_letter) values ('f0000000-0000-0000-0000-00000000000a', 'NekoTest', 'K');
insert into public.products (id, factory_id, name, unit_price, stock) values
  ('a0000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-00000000000a', 'Элс', 29000, 10),
  ('a0000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-00000000000a', 'Бэлэг', 0, 5);

-- COD order: 2 × 29,000 with 10% site discount (2 × 2,900)
insert into shop.orders (id, contact_name, contact_phone, items, gift_product_id, subtotal, discount_amount, payment_method, latitude, longitude, district, khoroo, address_line)
values ('b0000000-0000-0000-0000-000000000001', 'Тест', '99112233',
        '[{"product_id":"a0000000-0000-0000-0000-000000000001","name":"Элс","unit_price":29000,"site_unit_price":26100,"quantity":2}]',
        'a0000000-0000-0000-0000-000000000002', 58000, 5800, 'COD', 47.91, 106.92, 'СБД', '1-р хороо', '1-р байр');

select lives_ok($$ select shop.fulfil_order('b0000000-0000-0000-0000-000000000001') $$, 'fulfil_order creates the delivery');

select is((select d.amount_due from shop.orders o join public.deliveries d on d.id = o.delivery_id where o.id = 'b0000000-0000-0000-0000-000000000001'),
          52200.00::numeric, 'amount_due = goods after 10% discount');
select is((select d.discount_amount from shop.orders o join public.deliveries d on d.id = o.delivery_id where o.id = 'b0000000-0000-0000-0000-000000000001'),
          5800.00::numeric, 'delivery keeps the discount');
select matches((select d.code from shop.orders o join public.deliveries d on d.id = o.delivery_id where o.id = 'b0000000-0000-0000-0000-000000000001'),
          '^K\d{6}-\d{3}$', 'brand-letter order code');
select is((select status::text from shop.orders o join public.deliveries d on d.id = o.delivery_id where o.id = 'b0000000-0000-0000-0000-000000000001'),
          'UNASSIGNED', 'delivery waits for a courier');
select is((select stock from public.products where id = 'a0000000-0000-0000-0000-000000000001'), 8, 'stock reserved');
select is((select stock from public.products where id = 'a0000000-0000-0000-0000-000000000002'), 4, 'gift stock reserved');
select is((select count(*)::int from shop.order_events where order_id = 'b0000000-0000-0000-0000-000000000001' and type = 'PLACED'), 1, 'PLACED event written');

select is(shop.fulfil_order('b0000000-0000-0000-0000-000000000001'),
          (select delivery_id from shop.orders where id = 'b0000000-0000-0000-0000-000000000001'), 'fulfil_order is idempotent');

-- QPay: unpaid orders cannot become deliveries; paid ones are recorded as paid
insert into shop.orders (id, contact_name, contact_phone, items, subtotal, discount_amount, payment_method, state, latitude, longitude, district, khoroo, address_line)
values ('b0000000-0000-0000-0000-000000000002', 'QPay', '88112233',
        '[{"product_id":"a0000000-0000-0000-0000-000000000001","name":"Элс","unit_price":29000,"site_unit_price":26100,"quantity":1}]',
        29000, 2900, 'QPAY', 'PENDING_PAYMENT', 47.91, 106.92, 'ХУД', '3-р хороо', '2-р байр');

select throws_ok($$ select shop.fulfil_order('b0000000-0000-0000-0000-000000000002') $$, 'P0001', 'ORDER_NOT_PAID', 'unpaid QPay order is refused');

update shop.orders set payment_state = 'PAID', qpay_invoice_id = 'INV-1' where id = 'b0000000-0000-0000-0000-000000000002';
select shop.fulfil_order('b0000000-0000-0000-0000-000000000002');
select is((select d.payment_status::text || '/' || d.payment_method::text from shop.orders o join public.deliveries d on d.id = o.delivery_id where o.id = 'b0000000-0000-0000-0000-000000000002'),
          'PAID/QPAY', 'QPay delivery is already paid (courier collects nothing)');

-- Status change on the delivery reaches the website
update public.deliveries set status = 'CANCELLED', cancelled_at = now(), cancel_reason = 'test'
 where id = (select delivery_id from shop.orders where id = 'b0000000-0000-0000-0000-000000000001');
select is((select delivery_status::text from shop.order_events where order_id = 'b0000000-0000-0000-0000-000000000001' order by id desc limit 1),
          'CANCELLED', 'delivery status change → order event');

-- Only the backend (service_role) may fulfil orders
set local role authenticated;
select throws_ok($$ select shop.fulfil_order('b0000000-0000-0000-0000-000000000001') $$, '42501', null, 'authenticated users cannot call fulfil_order');
reset role;

select * from finish();
rollback;
