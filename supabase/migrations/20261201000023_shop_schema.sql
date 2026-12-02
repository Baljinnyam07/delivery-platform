-- =============================================================
-- NEKO 0023 · Website shop schema
--
-- Everything the nekocat.store website needs lives in schema `shop`.
-- It reads the shared catalogue (public.products / factories) and
-- turns a website order into a normal public.deliveries row through
-- private.create_delivery_core(), so the admin and the courier app
-- receive it exactly like an order typed in by staff.
--
-- * Website customers are NOT Supabase auth users: the NEKO backend
--   owns their OTP sign-in (shop.customers + shop.otp_challenges).
--   auth.users / profiles stay staff-only.
-- * Only the backend (service_role) writes orders. Admins read and
--   manage shop tables through RLS (private.is_admin()).
-- * Delivery status is never copied: v_orders joins deliveries.
-- * A trigger on deliveries writes shop.order_events, published on
--   Realtime for the website's live order tracking.
-- =============================================================

create schema if not exists shop;

-- -------------------------------------------------------------
-- Types
-- -------------------------------------------------------------
create type shop.order_state     as enum ('PENDING_PAYMENT', 'PLACED', 'CANCELLED', 'EXPIRED');
create type shop.pay_method      as enum ('COD', 'QPAY');
create type shop.pay_state       as enum ('UNPAID', 'PAID', 'REFUNDED');
create type shop.otp_channel     as enum ('SMS', 'EMAIL');
create type shop.campaign_channel as enum ('SMS', 'EMAIL');
create type shop.campaign_status as enum ('DRAFT', 'QUEUED', 'SENDING', 'SENT', 'FAILED');

-- -------------------------------------------------------------
-- Customers (website members) + OTP
-- -------------------------------------------------------------
create table shop.customers (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null default '' ,
  phone            text unique check (phone ~ '^[0-9]{8}$'),
  email            text unique check (email = lower(email) and email like '%@%'),
  marketing_opt_in boolean not null default true,
  created_at       timestamptz not null default now(),
  last_login_at    timestamptz,
  constraint customers_contact_chk check (phone is not null or email is not null)
);

create table shop.otp_challenges (
  id          uuid primary key default gen_random_uuid(),
  channel     shop.otp_channel not null,
  target      text not null,
  code_hash   text not null,
  attempts    integer not null default 0,
  expires_at  timestamptz not null,
  consumed_at timestamptz,
  created_at  timestamptz not null default now()
);
create index otp_challenges_target_idx on shop.otp_challenges (target, created_at desc);

-- -------------------------------------------------------------
-- Catalogue extras on top of public.products
-- -------------------------------------------------------------
create table shop.product_listings (
  product_id   uuid primary key references public.products (id) on delete cascade,
  slug         text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title        text not null,
  subtitle     text,
  description  text,
  category     text not null default 'other' check (category in ('litter', 'tools', 'scent', 'other')),
  images       text[] not null default '{}',
  badge        text,
  is_gift      boolean not null default false,   -- free deodorizer, priced 0 in public.products
  tint         text,                             -- pastel card colour
  sort         integer not null default 0,
  is_published boolean not null default true,
  updated_at   timestamptz not null default now()
);

-- -------------------------------------------------------------
-- Orders
-- -------------------------------------------------------------
create table shop.orders (
  id                 uuid primary key default gen_random_uuid(),
  public_token       uuid not null unique default gen_random_uuid(), -- tracking link without login
  customer_id        uuid references shop.customers (id) on delete set null,
  delivery_id        uuid unique references public.deliveries (id),
  state              shop.order_state not null default 'PLACED',
  contact_name       text not null check (btrim(contact_name) <> ''),
  contact_phone      text not null check (contact_phone ~ '^[0-9]{8}$'),
  contact_email      text,
  -- [{product_id, name, unit_price, site_unit_price, quantity}] snapshot at checkout
  items              jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  gift_product_id    uuid references public.products (id),
  subtotal           numeric(12, 2) not null check (subtotal >= 0),
  discount_rate      numeric(4, 3) not null default 0.100 check (discount_rate between 0 and 0.5),
  discount_amount    numeric(12, 2) not null default 0 check (discount_amount >= 0 and discount_amount <= subtotal),
  delivery_fee       numeric(12, 2) not null default 0 check (delivery_fee >= 0),
  total              numeric(12, 2) generated always as (subtotal - discount_amount + delivery_fee) stored,
  payment_method     shop.pay_method not null,
  payment_state      shop.pay_state not null default 'UNPAID',
  qpay_invoice_id    text,
  paid_at            timestamptz,
  latitude           double precision not null check (latitude between -90 and 90),
  longitude          double precision not null check (longitude between -180 and 180),
  place_id           text,
  formatted_address  text,                       -- from Google geocoding (step 1)
  district           text not null,
  khoroo             text not null,
  address_line       text not null,
  address_note       text,
  customer_note      text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create index orders_customer_idx on shop.orders (customer_id, created_at desc);
create index orders_state_idx on shop.orders (state, created_at desc);

create table shop.order_events (
  id               bigint generated always as identity primary key,
  order_id         uuid not null references shop.orders (id) on delete cascade,
  public_token     uuid not null,
  type             text not null, -- PLACED | PAID | STATUS | PAYMENT | CANCELLED
  delivery_status  public.delivery_status,
  payment_status   public.payment_status,
  created_at       timestamptz not null default now()
);
create index order_events_order_idx on shop.order_events (order_id, id);

-- -------------------------------------------------------------
-- Lucky wheel (UI first; spin rules come later)
-- -------------------------------------------------------------
create table shop.wheel_prizes (
  id           uuid primary key default gen_random_uuid(),
  label        text not null,
  color        text not null default '#0cb492',
  weight       integer not null default 1 check (weight >= 0),
  stock        integer check (stock >= 0),          -- null = unlimited
  reward_type  text not null default 'NOTE' check (reward_type in ('NOTE', 'DISCOUNT_PERCENT', 'DISCOUNT_AMOUNT', 'PRODUCT', 'FREE_DELIVERY', 'RESPIN')),
  reward_value text,
  sort         integer not null default 0,
  is_active    boolean not null default true
);

create table shop.wheel_spins (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null unique references shop.orders (id) on delete cascade, -- one spin per order
  customer_id  uuid references shop.customers (id) on delete set null,
  prize_id     uuid references shop.wheel_prizes (id),
  granted_at   timestamptz not null default now(),
  spun_at      timestamptz,
  redeemed_at  timestamptz
);

-- -------------------------------------------------------------
-- Vertical videos, settings
-- -------------------------------------------------------------
create table shop.videos (
  id            uuid primary key default gen_random_uuid(),
  title         text not null,
  video_path    text,           -- Storage object in bucket shop-videos (9:16 mp4)
  poster_path   text,
  external_url  text,           -- fallback: Facebook reel link
  views_label   text,
  sort          integer not null default 0,
  is_published  boolean not null default true,
  created_at    timestamptz not null default now()
);

create table shop.settings (
  key        text primary key,
  value      jsonb not null,
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- Later phase (schema only): campaigns, chatbot
-- -------------------------------------------------------------
create table shop.campaigns (
  id              uuid primary key default gen_random_uuid(),
  channel         shop.campaign_channel not null,
  segment_filter  jsonb not null default '{}'::jsonb,
  subject         text,
  body            text not null,
  status          shop.campaign_status not null default 'DRAFT',
  recipient_count integer not null default 0,
  sent_count      integer not null default 0,
  failed_count    integer not null default 0,
  created_by      uuid references public.profiles (id) default auth.uid(),
  created_at      timestamptz not null default now(),
  sent_at         timestamptz
);

create table shop.campaign_recipients (
  campaign_id  uuid not null references shop.campaigns (id) on delete cascade,
  customer_id  uuid not null references shop.customers (id) on delete cascade,
  status       text not null default 'PENDING',
  error        text,
  sent_at      timestamptz,
  primary key (campaign_id, customer_id)
);

create table shop.chat_messages (
  id          bigint generated always as identity primary key,
  session_id  uuid not null,
  customer_id uuid references shop.customers (id) on delete set null,
  role        text not null check (role in ('user', 'assistant')),
  content     text not null,
  created_at  timestamptz not null default now()
);
create index chat_messages_session_idx on shop.chat_messages (session_id, id);

-- -------------------------------------------------------------
-- updated_at
-- -------------------------------------------------------------
create trigger product_listings_set_updated_at before update on shop.product_listings
  for each row execute function private.set_updated_at();
create trigger orders_set_updated_at before update on shop.orders
  for each row execute function private.set_updated_at();

-- -------------------------------------------------------------
-- Read model: website order + live delivery state
-- -------------------------------------------------------------
create view shop.v_orders with (security_invoker = true) as
select o.*,
       d.code            as delivery_code,
       d.status          as delivery_status,
       d.payment_status  as delivery_payment_status,
       d.amount_due,
       d.assigned_at, d.started_at, d.delivered_at, d.cancelled_at
from shop.orders o
left join public.deliveries d on d.id = o.delivery_id;

-- Member list with purchase-history aggregates (admin filters).
create view shop.v_customer_stats with (security_invoker = true) as
select c.*,
       s.order_count,
       s.total_spent,
       s.last_order_at,
       coalesce(p.product_ids, '{}') as product_ids
from shop.customers c
left join lateral (
  select count(*)::integer as order_count, coalesce(sum(o.total), 0) as total_spent, max(o.created_at) as last_order_at
  from shop.orders o
  where o.customer_id = c.id and o.state = 'PLACED'
) s on true
left join lateral (
  select array_agg(distinct (i ->> 'product_id')::uuid) as product_ids
  from shop.orders o, jsonb_array_elements(o.items) i
  where o.customer_id = c.id and o.state = 'PLACED'
) p on true;

-- -------------------------------------------------------------
-- Order → delivery (the single integration point)
-- -------------------------------------------------------------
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
                          case when v_order.payment_method = 'QPAY' then 'QPay-ээр төлсөн' else 'Бэлнээр төлнө' end,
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

-- -------------------------------------------------------------
-- Delivery changes → order events (website live tracking)
-- -------------------------------------------------------------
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
  return null;
end;
$$;

create trigger deliveries_shop_events
  after update of status, payment_status on public.deliveries
  for each row
  when (old.status is distinct from new.status or old.payment_status is distinct from new.payment_status)
  execute function shop.on_delivery_change();

-- -------------------------------------------------------------
-- Privileges + RLS
-- -------------------------------------------------------------
grant usage on schema shop to authenticated, service_role;
grant all on all tables in schema shop to service_role;
grant all on all sequences in schema shop to service_role;
grant select on all tables in schema shop to authenticated;
grant insert, update, delete on shop.product_listings, shop.wheel_prizes, shop.videos, shop.settings, shop.campaigns to authenticated;
grant update (state) on shop.orders to authenticated;

revoke all on function shop.fulfil_order(uuid) from public, anon, authenticated;
grant execute on function shop.fulfil_order(uuid) to service_role;
revoke all on function shop.on_delivery_change() from public, anon, authenticated;

alter table shop.customers          enable row level security;
alter table shop.otp_challenges     enable row level security;
alter table shop.product_listings   enable row level security;
alter table shop.orders             enable row level security;
alter table shop.order_events       enable row level security;
alter table shop.wheel_prizes       enable row level security;
alter table shop.wheel_spins        enable row level security;
alter table shop.videos             enable row level security;
alter table shop.settings           enable row level security;
alter table shop.campaigns          enable row level security;
alter table shop.campaign_recipients enable row level security;
alter table shop.chat_messages      enable row level security;

-- Admin read on everything except OTP secrets; write where staff edit content.
create policy customers_admin    on shop.customers          for select to authenticated using ((select private.is_admin()));
create policy listings_admin     on shop.product_listings   for all    to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy orders_admin_read  on shop.orders             for select to authenticated using ((select private.is_admin()));
create policy orders_admin_state on shop.orders             for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy events_admin       on shop.order_events       for select to authenticated using ((select private.is_admin()));
create policy prizes_admin       on shop.wheel_prizes       for all    to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy spins_admin        on shop.wheel_spins        for select to authenticated using ((select private.is_admin()));
create policy videos_admin       on shop.videos             for all    to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy settings_admin     on shop.settings           for all    to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy campaigns_admin    on shop.campaigns          for all    to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy recipients_admin   on shop.campaign_recipients for select to authenticated using ((select private.is_admin()));
create policy chat_admin         on shop.chat_messages      for select to authenticated using ((select private.is_admin()));
revoke select on shop.otp_challenges from authenticated;

-- -------------------------------------------------------------
-- Realtime + Storage
-- -------------------------------------------------------------
alter publication supabase_realtime add table shop.order_events;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shop-videos', 'shop-videos', true, 104857600, array['video/mp4', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy shop_videos_admin_write on storage.objects for all to authenticated
  using (bucket_id = 'shop-videos' and (select private.is_admin()))
  with check (bucket_id = 'shop-videos' and (select private.is_admin()));

-- -------------------------------------------------------------
-- Default settings (editable in admin)
-- -------------------------------------------------------------
insert into shop.settings (key, value) values
  ('discount_rate', '0.10'::jsonb),
  ('delivery_fee',  '6000'::jsonb),
  ('wheel_start_at', '"2026-12-10T00:00:00+08:00"'::jsonb)
on conflict (key) do nothing;
