-- Lucky wheel: the prize now depends on how many bags of litter the order has,
-- not on how many times the customer has bought before.
--
--   1 bag      : Саваа тоглоом
--   2 bags     : Саваа тоглоом or Өнхөрдөг бөмбөг
--   3 bags     : Роллер, Өнхөрдөг бөмбөг or Элсний хутгуур
--   4 or more  : Муурны ор, Цамхаг жижиг or Элсний хутгуур
--   "Цамхаг том" and "Баярлалаа" stay on the wheel but never come up.
--
-- shop.wheel_prizes.spin_levels now lists bag counts (1, 2, 3, 4 = 4 or more).
-- Chance is still weight x stock left, so a prize with more stock comes up more often.

update shop.wheel_prizes set spin_levels = case label
    when 'Саваа тоглоом'   then '{1,2}'::integer[]
    when 'Өнхөрдөг бөмбөг' then '{2,3}'::integer[]
    when 'Роллер'          then '{3}'::integer[]
    when 'Элсний хутгуур'  then '{3,4}'::integer[]
    when 'Муурны ор'       then '{4}'::integer[]
    when 'Цамхаг жижиг'    then '{4}'::integer[]
    else '{}'::integer[]
  end;
alter table shop.wheel_prizes alter column spin_levels set default '{}';

-- Draws the prize for one spin:
--  * level = bags of litter in the spin's order (gift items not counted), at
--    most 4; a spin without an order, or an order without litter, is level 1;
--  * only active, in-stock prizes listed for that level;
--  * if all of them are out of stock: any in-stock prize of a lower level;
--  * if nothing is in stock at all: "Баярлалаа" (the only NOTE prize).
create or replace function shop.draw_spin(p_spin_id uuid)
returns table (spin_id uuid, prize_id uuid, label text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order  uuid;
  v_bags   integer;
  v_level  integer;
  v_tier   integer;
  v_prize  shop.wheel_prizes%rowtype;
  v_total  bigint := 0;
  v_r      double precision;
begin
  select s.order_id into v_order
  from shop.wheel_spins s
  where s.id = p_spin_id and s.spun_at is null
  for update of s;
  if not found then
    raise exception 'NO_SPINS_LEFT';
  end if;

  select coalesce(sum((i ->> 'quantity')::integer), 0) into v_bags
  from shop.orders o
  cross join lateral jsonb_array_elements(o.items) i
  join shop.product_listings l on l.product_id = (i ->> 'product_id')::uuid
  where o.id = v_order
    and l.category = 'litter'
    and coalesce((i ->> 'gift')::boolean, false) = false;
  v_level := least(greatest(coalesce(v_bags, 0), 1), 4);

  -- Lock the prize rows so two spins cannot take the last item of a prize.
  perform 1 from shop.wheel_prizes p where p.is_active for update;

  -- Tier 1: this level's prizes. 2: any lower level's. 3: "Баярлалаа".
  v_tier := 1;
  loop
    select coalesce(sum(p.weight::bigint * coalesce(p.stock, 1)), 0) into v_total
    from shop.wheel_prizes p
    where p.is_active and p.weight > 0 and (p.stock is null or p.stock > 0)
      and case v_tier
            when 1 then v_level = any(p.spin_levels)
            when 2 then exists (select 1 from unnest(p.spin_levels) l where l <= v_level)
            else p.reward_type = 'NOTE'
          end;
    exit when v_total > 0 or v_tier = 3;
    v_tier := v_tier + 1;
  end loop;
  if v_total = 0 then
    -- Even "Баярлалаа" is switched off: take it anyway rather than fail the spin.
    select p.* into v_prize from shop.wheel_prizes p where p.reward_type = 'NOTE' order by p.sort limit 1;
    if not found then
      raise exception 'NO_PRIZES_LEFT';
    end if;
  else
    v_r := random() * v_total;
    for v_prize in
      select p.*
      from shop.wheel_prizes p
      where p.is_active and p.weight > 0 and (p.stock is null or p.stock > 0)
        and case v_tier
              when 1 then v_level = any(p.spin_levels)
              when 2 then exists (select 1 from unnest(p.spin_levels) l where l <= v_level)
              else p.reward_type = 'NOTE'
            end
      order by p.sort
    loop
      v_r := v_r - v_prize.weight::bigint * coalesce(v_prize.stock, 1);
      exit when v_r < 0;
    end loop;
  end if;

  update shop.wheel_prizes p set stock = p.stock - 1 where p.id = v_prize.id and p.stock is not null;
  update shop.wheel_spins s set prize_id = v_prize.id, spun_at = now() where s.id = p_spin_id;

  return query select p_spin_id, v_prize.id, v_prize.label;
end;
$$;

revoke all on function shop.draw_spin(uuid) from public, anon, authenticated;
