-- Bank-transfer orders from the website wait for an admin. The delivery shows in
-- the admin straight away, but couriers cannot see or claim it (and get no
-- notification) until its payment is recorded. Voiding that payment hides an
-- unassigned delivery again. An admin can still assign a courier by hand.
alter table public.deliveries add column requires_prepayment boolean not null default false;

-- Same as before, plus requires_prepayment.
create or replace function private.create_delivery_core(
  p_delivery        jsonb,
  p_items           jsonb,
  p_amount          numeric,
  p_payment_method  public.payment_method
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id        uuid := coalesce(nullif(p_delivery ->> 'id', '')::uuid, gen_random_uuid());
  v_fee       numeric := coalesce(nullif(p_delivery ->> 'delivery_fee', '')::numeric, 0);
  v_item      jsonb;
  v_qty       integer;
  v_product   public.products;
  v_total     numeric := 0;
  v_summary   text;
  v_amount    numeric;
  v_brands    integer;
  v_letter    text;
begin
  -- Idempotent: a double-submitted form returns the existing delivery.
  if exists (select 1 from public.deliveries where id = v_id) then
    return v_id;
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'ITEMS_INVALID';
  end if;
  if (p_amount is not null and p_amount < 0) or v_fee < 0 then
    raise exception 'ITEMS_INVALID';
  end if;

  -- Brand letter from the products' factories.
  select count(distinct p.factory_id), min(f.code_letter)
    into v_brands, v_letter
  from jsonb_array_elements(p_items) e
  join public.products p on p.id = (e ->> 'product_id')::uuid
  join public.factories f on f.id = p.factory_id;

  v_letter := case when v_brands = 0 then 'D' when v_brands > 1 then 'M' else coalesce(v_letter, 'D') end;

  insert into public.deliveries (
    id, code, customer_name, customer_phone, address, address_note,
    latitude, longitude, package_description, notes, amount_due, delivery_fee, scheduled_date, requires_prepayment
  ) values (
    v_id,
    private.next_delivery_code(v_letter),
    btrim(p_delivery ->> 'customer_name'),
    btrim(p_delivery ->> 'customer_phone'),
    btrim(p_delivery ->> 'address'),
    nullif(btrim(p_delivery ->> 'address_note'), ''),
    nullif(p_delivery ->> 'latitude', '')::double precision,
    nullif(p_delivery ->> 'longitude', '')::double precision,
    nullif(btrim(p_delivery ->> 'package_description'), ''),
    nullif(btrim(p_delivery ->> 'notes'), ''),
    v_fee,
    v_fee,
    nullif(p_delivery ->> 'scheduled_date', '')::date,
    coalesce((p_delivery ->> 'requires_prepayment')::boolean, false)
  );

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item ->> 'quantity')::integer;
    if v_qty is null or v_qty <= 0 then
      raise exception 'ITEMS_INVALID';
    end if;

    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid
    for update;
    if not found or not v_product.is_active then
      raise exception 'PRODUCT_NOT_FOUND';
    end if;
    if v_product.stock < v_qty then
      raise exception 'NOT_ENOUGH_STOCK';
    end if;

    insert into public.delivery_items (delivery_id, product_id, factory_id, product_name, unit, unit_price, quantity)
    values (v_id, v_product.id, v_product.factory_id, v_product.name, v_product.unit, v_product.unit_price, v_qty);

    update public.products set stock = stock - v_qty where id = v_product.id;
    insert into public.stock_movements (product_id, quantity_change, stock_after, reason, delivery_id)
    values (v_product.id, -v_qty, v_product.stock - v_qty, 'DELIVERY', v_id);

    v_total := v_total + v_product.unit_price * v_qty;
  end loop;

  select string_agg(i.product_name || ' ×' || i.quantity, ', ' order by i.created_at, i.product_name)
    into v_summary
  from public.delivery_items i
  where i.delivery_id = v_id;

  v_amount := coalesce(p_amount, v_total) + v_fee;

  update public.deliveries
     set amount_due = v_amount,
         package_description = coalesce(v_summary, package_description)
   where id = v_id;

  if p_payment_method is not null then
    perform public.record_payment(v_id, p_payment_method, v_amount, null, 'Урьдчилж төлсөн');
  end if;

  return v_id;
end;
$$;

-- Same as 0026, with transfers marked requires_prepayment.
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
      'requires_prepayment', v_order.payment_method::text = 'BANK_TRANSFER',
      'notes',          concat_ws(' · ',
                          'Вэб захиалга',
                          case v_order.payment_method::text when 'QPAY' then 'QPay-ээр төлсөн' when 'BANK_TRANSFER' then 'Дансаар төлнө' else 'Бэлнээр төлнө' end,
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

create or replace function public.list_available_deliveries()
returns table (
  id                  uuid,
  code                text,
  address             text,
  address_note        text,
  latitude            double precision,
  longitude           double precision,
  package_description text,
  amount_due          numeric,
  scheduled_date      date,
  created_at          timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_courier();
  return query
    select d.id, d.code, d.address, d.address_note, d.latitude, d.longitude,
           d.package_description, d.amount_due, d.scheduled_date, d.created_at
    from public.deliveries d
    where d.status = 'UNASSIGNED'
      and (not d.requires_prepayment or d.payment_status = 'PAID')
    order by d.scheduled_date nulls last, d.created_at;
end;
$$;

create or replace function public.claim_delivery(p_delivery_id uuid)
returns public.deliveries
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := private.assert_courier();
  v_delivery public.deliveries;
begin
  perform private.set_status_note(null);

  update public.deliveries
     set status = 'ASSIGNED', courier_id = v_uid, assigned_at = now()
   where id = p_delivery_id
     and status = 'UNASSIGNED'
     and (not requires_prepayment or payment_status = 'PAID')
  returning * into v_delivery;

  if not found then
    perform private.raise_delivery_state_error(p_delivery_id, 'DELIVERY_NOT_AVAILABLE');
  end if;

  insert into public.delivery_assignments (delivery_id, courier_id, start_action, started_by)
  values (p_delivery_id, v_uid, 'CLAIMED', v_uid);

  return v_delivery;
end;
$$;

create or replace function private.notify_delivery_available()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_previous_courier uuid := case when tg_op = 'UPDATE' then old.courier_id end;
begin
  if new.status <> 'UNASSIGNED' or (new.requires_prepayment and new.payment_status <> 'PAID') then
    return null;
  end if;
  -- Couriers could already see it.
  if tg_op = 'UPDATE' and old.status = 'UNASSIGNED' and (not old.requires_prepayment or old.payment_status = 'PAID') then
    return null;
  end if;
  -- Created by a courier → assigned to them in the same transaction.
  if tg_op = 'INSERT' and private.is_active_courier() then
    return null;
  end if;

  insert into public.notifications (recipient_id, type, title, body)
  select p.id,
         'DELIVERY_AVAILABLE',
         'Шинэ хүргэлт: ' || new.code,
         left(new.address, 140)
  from public.profiles p
  where p.role = 'COURIER'
    and p.is_active
    and p.id is distinct from v_previous_courier;

  return null;
end;
$$;

drop trigger deliveries_notify_available on public.deliveries;
create trigger deliveries_notify_available
  after insert or update of status, payment_status on public.deliveries
  for each row execute function private.notify_delivery_available();
