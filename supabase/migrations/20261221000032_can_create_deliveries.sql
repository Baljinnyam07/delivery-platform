-- =============================================================
-- NEKO 0032 · Accounts that may not create deliveries
--
-- One person holds an admin account (bilgee@nekostore.mn) and a courier
-- account (phone 88994995) and was entering the same delivery twice. Those
-- two accounts no longer create deliveries: the admin site hides
-- «Шинэ хүргэлт» (button, N shortcut, command menu) and the courier app
-- hides «Захиалга». Everything else on both accounts stays as it was.
--
-- * profiles.can_create_deliveries (default true): false hides the buttons.
-- * A trigger on deliveries refuses inserts by a signed-in user whose flag
--   is false, so an old app version or a direct call cannot get round it.
--   Website orders are inserted by the backend (service role, no auth.uid())
--   and are not affected.
-- * Like can_confirm_transfers, users cannot change it themselves: the
--   column-level update grant on profiles (0006) does not include it.
-- =============================================================

alter table public.profiles add column can_create_deliveries boolean not null default true;

create or replace function private.deliveries_creator_allowed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and exists (
    select 1 from public.profiles where id = auth.uid() and not can_create_deliveries
  ) then
    raise exception 'DELIVERY_CREATE_NOT_ALLOWED';
  end if;
  return new;
end;
$$;

create trigger deliveries_creator_allowed
  before insert on public.deliveries
  for each row execute function private.deliveries_creator_allowed();

update public.profiles
   set can_create_deliveries = false
 where id in (select id from auth.users where lower(email) = 'bilgee@nekostore.mn')
    or (role = 'COURIER' and regexp_replace(coalesce(phone, ''), '\D', '', 'g') in ('88994995', '97688994995'));
