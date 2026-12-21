-- =====================================================================
-- Saves each customer's pickup/delivery choice, area and address, so
-- picking a saved customer on the New order screen fills them in.
-- They're updated every time an order is saved for that customer.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- =====================================================================
alter table customers add column if not exists fulfillment text check (fulfillment in ('pickup', 'delivery'));
alter table customers add column if not exists area text;
alter table customers add column if not exists address text;

-- Fill them in for existing customers from their latest order.
update customers c
set fulfillment = o.fulfillment, area = o.area, address = o.address
from (
  select distinct on (customer_id) customer_id, fulfillment, area, address
  from orders
  where customer_id is not null
  order by customer_id, created_at desc
) o
where o.customer_id = c.id and c.fulfillment is null;

-- Faster name search as the list grows.
create index if not exists customers_name_idx on customers (lower(name));
