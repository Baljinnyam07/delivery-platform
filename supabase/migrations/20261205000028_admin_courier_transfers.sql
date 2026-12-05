-- Admin couriers ("Админ курьер"): couriers who also check bank transfers.
-- Website bank-transfer orders wait unpaid (0027). An admin courier sees them in
-- the courier app's "Данс" tab, checks the bank account and confirms the
-- payment; the delivery then reaches the other couriers. Admins can still
-- confirm from the admin site with "Төлбөр бүртгэх".
-- Couriers cannot turn this on for themselves: authenticated users may update
-- only full_name, phone and expo_push_token (0006); admins use the function below.

alter table public.profiles add column can_confirm_transfers boolean not null default false;

-- New notification for admin couriers when a transfer order arrives.
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('DELIVERY_ASSIGNED', 'DELIVERY_REMOVED', 'DELIVERY_CANCELLED', 'DELIVERY_AVAILABLE', 'TRANSFER_PENDING'));

create or replace function public.set_courier_confirms_transfers(p_courier_id uuid, p_on boolean)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  perform private.assert_admin();

  update public.profiles
     set can_confirm_transfers = p_on
   where id = p_courier_id and role = 'COURIER'
  returning * into v_profile;
  if not found then
    raise exception 'COURIER_NOT_FOUND';
  end if;

  return v_profile;
end;
$$;

-- An active courier who is an admin courier.
create or replace function private.assert_transfer_checker()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.assert_courier();
begin
  if not exists (select 1 from public.profiles where id = v_uid and can_confirm_transfers) then
    raise exception 'NOT_AUTHORIZED';
  end if;
  return v_uid;
end;
$$;

-- Transfer orders still waiting for their money, oldest first. The phone is
-- shown: customers put it in the bank transfer's description.
create or replace function public.list_pending_transfers()
returns table (
  id uuid, code text, customer_name text, customer_phone text, address text,
  package_description text, amount_due numeric, created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.assert_transfer_checker();
  return query
    select d.id, d.code, d.customer_name, d.customer_phone, d.address,
           d.package_description, d.amount_due, d.created_at
    from public.deliveries d
    where d.requires_prepayment and d.payment_status = 'UNPAID' and d.status <> 'CANCELLED'
    order by d.created_at;
end;
$$;

-- The money arrived: record the full payment as a bank transfer. Recording
-- it releases the delivery to couriers (notify_delivery_available) and marks
-- the website order paid (shop.on_delivery_change).
create or replace function public.confirm_transfer(p_delivery_id uuid)
returns public.payment_records
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := private.assert_transfer_checker();
  v_delivery public.deliveries;
  v_payment  public.payment_records;
begin
  select * into v_delivery from public.deliveries where id = p_delivery_id for update;
  if not found then
    raise exception 'DELIVERY_NOT_FOUND';
  end if;
  if not v_delivery.requires_prepayment or v_delivery.status = 'CANCELLED' then
    raise exception 'PAYMENT_NOT_ALLOWED';
  end if;
  if v_delivery.payment_status = 'PAID' then
    raise exception 'PAYMENT_ALREADY_RECORDED';
  end if;

  begin
    insert into public.payment_records (delivery_id, amount, method, recorded_by, note)
    values (p_delivery_id, v_delivery.amount_due, 'BANK_TRANSFER', v_uid, 'Дансаар · админ курьер шалгасан')
    returning * into v_payment;
  exception when unique_violation then
    raise exception 'PAYMENT_ALREADY_RECORDED';
  end;

  update public.deliveries
     set payment_status = 'PAID', payment_method = 'BANK_TRANSFER'
   where id = p_delivery_id;

  return v_payment;
end;
$$;

-- Tell admin couriers about every new transfer order.
create or replace function private.notify_transfer_pending()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (recipient_id, type, title, body, delivery_id)
  select p.id, 'TRANSFER_PENDING', 'Дансаа шалгах: ' || new.code, new.customer_name || ' · ' || new.customer_phone, new.id
  from public.profiles p
  where p.role = 'COURIER' and p.is_active and p.can_confirm_transfers;
  return null;
end;
$$;

create trigger deliveries_notify_transfer_pending
  after insert on public.deliveries
  for each row
  when (new.requires_prepayment)
  execute function private.notify_transfer_pending();

revoke all on function public.set_courier_confirms_transfers(uuid, boolean) from public, anon;
revoke all on function public.list_pending_transfers() from public, anon;
revoke all on function public.confirm_transfer(uuid) from public, anon;
revoke all on function private.assert_transfer_checker() from public, anon, authenticated;
revoke all on function private.notify_transfer_pending() from public, anon, authenticated;
grant execute on function public.set_courier_confirms_transfers(uuid, boolean) to authenticated;
grant execute on function public.list_pending_transfers() to authenticated;
grant execute on function public.confirm_transfer(uuid) to authenticated;
