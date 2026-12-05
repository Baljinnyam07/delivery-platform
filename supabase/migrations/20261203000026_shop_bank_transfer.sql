-- The website takes QPay or a bank transfer (cash is no longer offered).
-- A transfer order is placed when the customer says the money was sent. It
-- becomes a delivery right away, still unpaid: staff check the account and
-- record the payment as BANK_TRANSFER once the money has arrived.
alter type shop.pay_method add value if not exists 'BANK_TRANSFER';

-- Same as 0023, with the transfer named in the courier's notes.
create or replace function shop.fulfil_order(p_order_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order     shop.orders;
  v_items     jsonb;
  v_delivery  uuid;
  v_gift      text;
  v_address   text;
  v_amount    numeric;
begin
  select * into v_order from shop.orders where id = p_order_id for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;
  if v_order.delivery_id is not null then
    return v_order.delivery_id;                      -- idempotent
  end if;
  if v_order.state not in ('PLACED', 'PENDING_PAYMENT') then
    raise exception 'ORDER_NOT_FULFILLABLE';
  end if;
  if v_order.payment_method = 'QPAY' and v_order.payment_state <> 'PAID' then
    raise exception 'ORDER_NOT_PAID';
  end if;

  select jsonb_agg(jsonb_build_object('product_id', i ->> 'product_id', 'quantity', (i ->> 'quantity')::integer))
    into v_items
  from jsonb_array_elements(v_order.items) i;

  if v_order.gift_product_id is not null then
    v_items := v_items || jsonb_build_array(jsonb_build_object('product_id', v_order.gift_product_id, 'quantity', 1));
    select name into v_gift from public.products where id = v_order.gift_product_id;
  end if;

  v_address := concat_ws(', ', v_order.district, v_order.khoroo, v_order.address_line);

  v_delivery := private.create_delivery_core(
    jsonb_build_object(
      'customer_name',  v_order.contact_name,
      'customer_phone', v_order.contact_phone,
      'address',        v_address,
      'address_note',   v_order.address_note,
      'latitude',       v_order.latitude,
      'longitude',      v_order.longitude,
      'delivery_fee',   v_order.delivery_fee,
      'notes',          concat_ws(' · ',
                          'Вэб захиалга',
                          case v_order.payment_method::text when 'QPAY' then 'QPay-ээр төлсөн' when 'BANK_TRANSFER' then 'Дансаар шилжүүлсэн гэсэн, төлбөрийг шалгах' else 'Бэлнээр төлнө' end,
                          case when v_gift is not null then 'Бэлэг: ' || v_gift end,
                          nullif(btrim(v_order.customer_note), ''))
    ),
    v_items,
    v_order.subtotal - v_order.discount_amount,      -- goods amount after the site discount
    null
  );

  update public.deliveries
     set discount_amount = v_order.discount_amount
   where id = v_delivery
  returning amount_due into v_amount;

  if v_order.payment_method = 'QPAY' then
    insert into public.payment_records (delivery_id, amount, method, recorded_by, note)
    values (v_delivery, v_amount, 'QPAY', null, 'QPay · ' || coalesce(v_order.qpay_invoice_id, '—'));
    update public.deliveries set payment_status = 'PAID', payment_method = 'QPAY' where id = v_delivery;
  end if;

  update shop.orders set delivery_id = v_delivery, state = 'PLACED' where id = p_order_id;

  insert into shop.order_events (order_id, public_token, type, delivery_status, payment_status)
  select v_order.id, v_order.public_token, 'PLACED', d.status, d.payment_status
  from public.deliveries d where d.id = v_delivery;

  return v_delivery;
end;
$$;

-- Same as 0024, for every order not paid through QPay: recording the delivery's
-- payment marks the website order paid and grants its lucky-wheel spin.
create or replace function shop.on_delivery_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into shop.order_events (order_id, public_token, type, delivery_status, payment_status)
  select o.id, o.public_token,
         case when new.status is distinct from old.status then 'STATUS' else 'PAYMENT' end,
         new.status, new.payment_status
  from shop.orders o
  where o.delivery_id = new.id;

  if new.payment_status = 'PAID' and old.payment_status is distinct from new.payment_status then
    update shop.orders o
       set payment_state = 'PAID', paid_at = coalesce(o.paid_at, now())
     where o.delivery_id = new.id and o.payment_method <> 'QPAY' and o.payment_state <> 'PAID';

    insert into shop.wheel_spins (order_id, customer_id)
    select o.id, o.customer_id
      from shop.orders o
     where o.delivery_id = new.id and o.payment_method <> 'QPAY'
    on conflict (order_id) do nothing;
  end if;
  return null;
end;
$$;
