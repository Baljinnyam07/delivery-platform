-- The website no longer asks for a map pin: couriers go by the typed address.
-- Deliveries already allow orders without coordinates.
alter table shop.orders alter column latitude drop not null;
alter table shop.orders alter column longitude drop not null;
alter table shop.orders add constraint orders_location_pair check ((latitude is null) = (longitude is null));
