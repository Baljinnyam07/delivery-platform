-- =============================================================
-- NEKO 0022 · Delivery discount + payments recorded by the system
--
-- * deliveries.discount_amount: goods discount already taken off
--   amount_due (website orders: 10%). delivery_items keep the list
--   price snapshot; the report subtracts the discount, spread over a
--   delivery's lines by their share of the goods total.
-- * payment_records.recorded_by may be null only for QPAY: online
--   payments are confirmed by the payment provider, not by a person.
-- Existing rows are unaffected (discount 0, recorded_by set).
-- =============================================================

alter table public.deliveries
  add column discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0);

alter table public.payment_records
  alter column recorded_by drop not null,
  add constraint payment_records_recorded_by_chk check (recorded_by is not null or method = 'QPAY');

-- -------------------------------------------------------------
-- Factory report: delivered_amount is net of the delivery discount
-- (same signature and columns as 0014).
-- -------------------------------------------------------------
create or replace function public.get_factory_report(p_from date, p_to date)
returns table (
  factory_id        uuid,
  factory_name      text,
  product_id        uuid,
  product_name      text,
  unit              text,
  unit_price        numeric,
  delivered_qty     integer,
  delivered_amount  numeric,
  in_transit_qty    integer,
  cancelled_qty     integer,
  stock             integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 366 then
    raise exception 'INVALID_RANGE';
  end if;

  return query
  with raw as (
    select i.product_id, i.quantity, i.line_total, d.status, d.discount_amount,
           sum(i.line_total) over (partition by i.delivery_id) as goods_total,
           (d.delivered_at at time zone 'Asia/Ulaanbaatar')::date as delivered_day,
           (d.cancelled_at at time zone 'Asia/Ulaanbaatar')::date as cancelled_day
    from public.delivery_items i
    join public.deliveries d on d.id = i.delivery_id
  ), lines as (
    select r.*,
           r.line_total - case when r.discount_amount > 0 and r.goods_total > 0
                               then round(r.discount_amount * r.line_total / r.goods_total, 2)
                               else 0 end as net_total
    from raw r
  )
  select
    f.id, f.name, p.id, p.name, p.unit, p.unit_price,
    coalesce((select sum(l.quantity) from lines l
              where l.product_id = p.id and l.status = 'DELIVERED'
                and l.delivered_day between p_from and p_to), 0)::integer,
    coalesce((select sum(l.net_total) from lines l
              where l.product_id = p.id and l.status = 'DELIVERED'
                and l.delivered_day between p_from and p_to), 0)::numeric,
    coalesce((select sum(l.quantity) from lines l
              where l.product_id = p.id and l.status in ('UNASSIGNED', 'ASSIGNED', 'IN_PROGRESS')), 0)::integer,
    coalesce((select sum(l.quantity) from lines l
              where l.product_id = p.id and l.status = 'CANCELLED'
                and l.cancelled_day between p_from and p_to), 0)::integer,
    p.stock
  from public.factories f
  join public.products p on p.factory_id = f.id
  order by f.name, p.name;
end;
$$;
revoke all on function public.get_factory_report(date, date) from public, anon;
grant execute on function public.get_factory_report(date, date) to authenticated;
