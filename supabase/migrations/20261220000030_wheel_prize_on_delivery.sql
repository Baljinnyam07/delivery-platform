-- When a customer wins a real prize on the lucky wheel, the courier must bring
-- it. The prize is added to the order's delivery right after the spin:
--   * notes:               a new line "🎁 Хүрдний бэлэг: <prize>" (shown in the courier app's note box
--                          and the admin delivery page)
--   * package_description: a new line "Хүрдний бэлэг: <prize> ×1" (shown in the courier lists)
-- "Баярлалаа" (NOTE) is not a gift and adds nothing. A spin without an order or
-- without a delivery yet adds nothing either.

create or replace function shop.on_wheel_prize()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_label    text;
  v_type     text;
  v_delivery uuid;
begin
  if new.prize_id is null or new.prize_id is not distinct from old.prize_id then
    return new;
  end if;

  select p.label, p.reward_type into v_label, v_type from shop.wheel_prizes p where p.id = new.prize_id;
  if v_type is distinct from 'PRODUCT' then
    return new;
  end if;

  select o.delivery_id into v_delivery from shop.orders o where o.id = new.order_id;
  if v_delivery is null then
    return new;
  end if;

  update public.deliveries d
     set notes = concat_ws(E'\n', nullif(btrim(d.notes), ''), '🎁 Хүрдний бэлэг: ' || v_label),
         package_description = concat_ws(E'\n', nullif(btrim(d.package_description), ''), 'Хүрдний бэлэг: ' || v_label || ' ×1')
   where d.id = v_delivery;

  return new;
end;
$$;

revoke all on function shop.on_wheel_prize() from public, anon, authenticated;

drop trigger if exists wheel_prize_on_delivery on shop.wheel_spins;
create trigger wheel_prize_on_delivery
  after update of prize_id on shop.wheel_spins
  for each row execute function shop.on_wheel_prize();

-- Prizes won since the wheel restarted (2026-12-19 22:53) but before this trigger existed:
-- put them on their deliveries too
-- (once; a delivery that already names its prize is left alone).
update public.deliveries d
   set notes = concat_ws(E'\n', nullif(btrim(d.notes), ''), '🎁 Хүрдний бэлэг: ' || p.label),
       package_description = concat_ws(E'\n', nullif(btrim(d.package_description), ''), 'Хүрдний бэлэг: ' || p.label || ' ×1')
  from shop.wheel_spins s
  join shop.wheel_prizes p on p.id = s.prize_id and p.reward_type = 'PRODUCT'
  join shop.orders o on o.id = s.order_id
 where d.id = o.delivery_id
   and s.spun_at >= '2026-12-19T14:53:00Z'
   and coalesce(d.notes, '') not like '%Хүрдний бэлэг%';
