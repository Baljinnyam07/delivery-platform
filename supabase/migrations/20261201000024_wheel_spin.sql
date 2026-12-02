-- Lucky wheel: real spins.
-- A spin right is a shop.wheel_spins row with spun_at null. A QPay order gets
-- one when it is paid (backend: OrdersService.markPaid); staff can also grant
-- rights without an order (gifts, tests).
-- shop.draw_spin() draws a prize server-side by weight among active, in-stock
-- prizes, takes one from stock and records it on the spin (and so on the
-- order), all in one transaction.

-- order_id stays unique, so an order still gives at most one spin.
alter table shop.wheel_spins alter column order_id drop not null;
alter table shop.wheel_spins add column if not exists note text;

-- Which purchases a prize can come up on (see shop.draw_spin for the levels).
alter table shop.wheel_prizes add column if not exists spin_levels integer[] not null default '{2,4,6}';

-- Draws the prize for one spin, following the wheel rules:
--  * purchase number n = the customer's earlier spins + 1 (same member, or the
--    same phone for guests);
--  * odd purchases (1st, 3rd, 5th …) are level 1: always "Баярлалаа";
--  * even purchases are level 2, 4 or 6 (6 = 6th, 8th, 10th …); each level has
--    its own prizes (spin_levels), e.g. 2nd: Роллер / Өнхөрдөг бөмбөг / Саваа,
--    4th adds Цамхаг жижиг / Муурны ор, 6th and later add Элсний хутгуур;
--  * only active, in-stock prizes; one the customer already won is avoided
--    while others remain;
--  * chance = weight x stock left, so prizes with more stock come up more
--    often ("Баярлалаа" has no stock and counts as the others' average).
-- When nothing fits, repeats are allowed, then it falls back to "Баярлалаа".
create or replace function shop.draw_spin(p_spin_id uuid)
returns table (spin_id uuid, prize_id uuid, label text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer uuid;
  v_phone    text;
  v_count    integer;
  v_level    integer;
  v_won      uuid[];
  v_tier     integer;
  v_prize    shop.wheel_prizes%rowtype;
  v_total    bigint := 0;
  v_unl      integer := 1;
  v_r        double precision;
begin
  select s.customer_id, coalesce(o.contact_phone, c.phone) into v_customer, v_phone
  from shop.wheel_spins s
  left join shop.orders o on o.id = s.order_id
  left join shop.customers c on c.id = s.customer_id
  where s.id = p_spin_id and s.spun_at is null
  for update of s;
  if not found then
    raise exception 'NO_SPINS_LEFT';
  end if;

  -- The customer's earlier spins.
  select count(*), array_agg(p.id) into v_count, v_won
  from shop.wheel_spins s
  join shop.wheel_prizes p on p.id = s.prize_id
  left join shop.orders o on o.id = s.order_id
  left join shop.customers c on c.id = s.customer_id
  where s.spun_at is not null and s.id <> p_spin_id
    and ((v_customer is not null and s.customer_id = v_customer)
      or (v_phone is not null and coalesce(o.contact_phone, c.phone) = v_phone));
  v_level := case when (v_count + 1) % 2 = 1 then 1 else least(v_count + 1, 6) end;

  -- Lock the prize rows so two spins cannot take the last item of a prize.
  perform 1 from shop.wheel_prizes p where p.is_active for update;

  -- Tier 1: all rules. 2: allow repeats. 3: "Баярлалаа".
  -- (A while loop: a FOR loop variable would not keep its value after the loop.)
  v_tier := 1;
  loop
    -- Unlimited prizes ("Баярлалаа") count as the average stock of the others.
    select coalesce(round(avg(p.stock))::integer, 1) into v_unl
    from shop.wheel_prizes p
    where p.is_active and p.weight > 0 and (p.stock is null or p.stock > 0)
      and ((v_tier <= 2 and v_level = any(p.spin_levels)) or (v_tier = 3 and p.reward_type = 'NOTE'))
      and (v_tier >= 2 or p.reward_type = 'NOTE' or v_won is null or not (p.id = any(v_won)))
      and p.stock is not null;
    select coalesce(sum(p.weight::bigint * coalesce(p.stock, v_unl)), 0) into v_total
    from shop.wheel_prizes p
    where p.is_active and p.weight > 0 and (p.stock is null or p.stock > 0)
      and ((v_tier <= 2 and v_level = any(p.spin_levels)) or (v_tier = 3 and p.reward_type = 'NOTE'))
      and (v_tier >= 2 or p.reward_type = 'NOTE' or v_won is null or not (p.id = any(v_won)));
    exit when v_total > 0 or v_tier = 3;
    v_tier := v_tier + 1;
  end loop;
  if v_total = 0 then
    raise exception 'NO_PRIZES_LEFT';
  end if;

  v_r := random() * v_total;
  for v_prize in
    select p.*
    from shop.wheel_prizes p
    where p.is_active and p.weight > 0 and (p.stock is null or p.stock > 0)
      and ((v_tier <= 2 and v_level = any(p.spin_levels)) or (v_tier = 3 and p.reward_type = 'NOTE'))
      and (v_tier >= 2 or p.reward_type = 'NOTE' or v_won is null or not (p.id = any(v_won)))
    order by p.sort
  loop
    v_r := v_r - v_prize.weight::bigint * coalesce(v_prize.stock, v_unl);
    exit when v_r < 0;
  end loop;

  update shop.wheel_prizes p set stock = p.stock - 1 where p.id = v_prize.id and p.stock is not null;
  update shop.wheel_spins s set prize_id = v_prize.id, spun_at = now() where s.id = p_spin_id;

  return query select p_spin_id, v_prize.id, v_prize.label;
end;
$$;

-- A member spends their oldest unused right.
create or replace function shop.spin_wheel(p_customer_id uuid)
returns table (spin_id uuid, prize_id uuid, label text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spin uuid;
begin
  select s.id into v_spin
  from shop.wheel_spins s
  where s.customer_id = p_customer_id and s.spun_at is null
  order by s.granted_at
  limit 1
  for update skip locked;
  if v_spin is null then
    raise exception 'NO_SPINS_LEFT';
  end if;
  return query select * from shop.draw_spin(v_spin);
end;
$$;

-- The spin that came with one paid order (popup right after QPay payment).
create or replace function shop.spin_wheel_for_order(p_order_id uuid)
returns table (spin_id uuid, prize_id uuid, label text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_spin uuid;
begin
  select s.id into v_spin from shop.wheel_spins s where s.order_id = p_order_id and s.spun_at is null;
  if v_spin is null then
    raise exception 'NO_SPINS_LEFT';
  end if;
  return query select * from shop.draw_spin(v_spin);
end;
$$;

revoke all on function shop.draw_spin(uuid) from public, anon, authenticated;
revoke all on function shop.spin_wheel(uuid) from public, anon, authenticated;
revoke all on function shop.spin_wheel_for_order(uuid) from public, anon, authenticated;
grant execute on function shop.spin_wheel(uuid) to service_role;
grant execute on function shop.spin_wheel_for_order(uuid) to service_role;

-- Cash on delivery: when the courier marks the delivery paid, the website order
-- becomes paid too and earns its lucky-wheel spin (QPay orders get theirs in the
-- backend when the payment is confirmed).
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
     where o.delivery_id = new.id and o.payment_method = 'COD' and o.payment_state <> 'PAID';

    insert into shop.wheel_spins (order_id, customer_id)
    select o.id, o.customer_id
      from shop.orders o
     where o.delivery_id = new.id and o.payment_method = 'COD'
    on conflict (order_id) do nothing;
  end if;
  return null;
end;
$$;

-- Wheel status and dates, edited on the admin "Хүрд" page:
-- wheel_status: SOON ("Тун удахгүй") | ACTIVE (runs from wheel_start_at to
-- wheel_end_at) | ENDED. wheel_end_at = "" means no end date.
insert into shop.settings (key, value) values
  ('wheel_status', '"ACTIVE"'::jsonb),
  ('wheel_end_at', '""'::jsonb)
on conflict (key) do nothing;
