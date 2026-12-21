-- =====================================================================
-- PLACEHOLDER cakes and prices, so the order screen has something to show.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
--
-- These are NOT the real menu. When the real flavor/size/price list is
-- ready, it will replace these.
-- sort_order controls the order of the buttons on the New order screen.
-- =====================================================================
insert into products (flavor, size, sort_order) values
  ('Chocolate',  '6"',  10), ('Chocolate',  '8"',  11), ('Chocolate',  '10"', 12),
  ('Ube',        '6"',  20), ('Ube',        '8"',  21), ('Ube',        '10"', 22),
  ('Mocha',      '6"',  30), ('Mocha',      '8"',  31), ('Mocha',      '10"', 32),
  ('Red Velvet', '6"',  40), ('Red Velvet', '8"',  41), ('Red Velvet', '10"', 42);

-- Regular price by size; returning = 50 less; reseller = 100 less. (Made up.)
insert into prices (product_id, customer_type, price)
select p.id, t.customer_type,
       (case p.size when '6"' then 450 when '8"' then 650 else 900 end) - t.discount
from products p
cross join (values ('regular', 0), ('returning', 50), ('reseller', 100)) as t (customer_type, discount);
