-- =============================================================
-- NEKO 0031 · QPay income in the reports
--
-- get_daily_report and get_dashboard_stats were written before
-- QPay (0021) and only summed CASH and BANK_TRANSFER payment
-- records, so online QPay income was missing from the revenue
-- figures. Both now also return the QPAY sum.
--
-- get_daily_report also counted a payment on the day it was
-- recorded. QPay is recorded when the order is placed and a bank
-- transfer when it is confirmed, so a day could show 15 deliveries
-- and almost no income. Its income now belongs to the day the
-- delivery was delivered, next to the delivered count.
-- (get_dashboard_stats, on the Payments page, stays by record date.)
--
-- get_daily_report gains a column, so it is dropped and recreated
-- (a function's return type cannot be changed in place).
-- =============================================================

drop function if exists public.get_daily_report(date, date);

create function public.get_daily_report(p_from date, p_to date)
returns table (
  day       date,
  created   integer,
  delivered integer,
  cancelled integer,
  cash      numeric,
  transfer  numeric,
  qpay      numeric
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
  with days as (
    select g::date as day from generate_series(p_from, p_to, interval '1 day') g
  ),
  d as (
    select (created_at   at time zone 'Asia/Ulaanbaatar')::date as created_day,
           (delivered_at at time zone 'Asia/Ulaanbaatar')::date as delivered_day,
           (cancelled_at at time zone 'Asia/Ulaanbaatar')::date as cancelled_day
    from public.deliveries
  ),
  p as (
    select (dl.delivered_at at time zone 'Asia/Ulaanbaatar')::date as day, pr.method, pr.amount
    from public.payment_records pr
    join public.deliveries dl on dl.id = pr.delivery_id
    where pr.voided_at is null and dl.status = 'DELIVERED'
  )
  select
    days.day,
    (select count(*) from d where d.created_day = days.day)::integer,
    (select count(*) from d where d.delivered_day = days.day)::integer,
    (select count(*) from d where d.cancelled_day = days.day)::integer,
    (select coalesce(sum(p.amount), 0) from p where p.day = days.day and p.method = 'CASH'),
    (select coalesce(sum(p.amount), 0) from p where p.day = days.day and p.method = 'BANK_TRANSFER'),
    (select coalesce(sum(p.amount), 0) from p where p.day = days.day and p.method = 'QPAY')
  from days
  order by days.day;
end;
$$;

revoke all on function public.get_daily_report(date, date) from public, anon;
grant execute on function public.get_daily_report(date, date) to authenticated;

create or replace function public.get_dashboard_stats(p_from timestamptz, p_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_admin();
  if p_from is null or p_to is null or p_to <= p_from then
    raise exception 'INVALID_RANGE';
  end if;

  return jsonb_build_object(
    'created',          (select count(*) from public.deliveries where created_at >= p_from and created_at < p_to),
    'delivered',        (select count(*) from public.deliveries where delivered_at >= p_from and delivered_at < p_to),
    'cancelled',        (select count(*) from public.deliveries where cancelled_at >= p_from and cancelled_at < p_to),
    'unassigned_now',   (select count(*) from public.deliveries where status = 'UNASSIGNED'),
    'assigned_now',     (select count(*) from public.deliveries where status = 'ASSIGNED'),
    'in_progress_now',  (select count(*) from public.deliveries where status = 'IN_PROGRESS'),
    'unpaid_count',     (select count(*) from public.deliveries
                          where payment_status = 'UNPAID' and amount_due > 0 and status <> 'CANCELLED'),
    'unpaid_amount',    (select coalesce(sum(amount_due), 0) from public.deliveries
                          where payment_status = 'UNPAID' and amount_due > 0 and status <> 'CANCELLED'),
    'collected_cash',   (select coalesce(sum(amount), 0) from public.payment_records
                          where voided_at is null and method = 'CASH' and recorded_at >= p_from and recorded_at < p_to),
    'collected_transfer', (select coalesce(sum(amount), 0) from public.payment_records
                          where voided_at is null and method = 'BANK_TRANSFER' and recorded_at >= p_from and recorded_at < p_to),
    'collected_qpay',   (select coalesce(sum(amount), 0) from public.payment_records
                          where voided_at is null and method = 'QPAY' and recorded_at >= p_from and recorded_at < p_to)
  );
end;
$$;
