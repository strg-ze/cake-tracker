-- =====================================================================
-- The real menu (first part), from the "Updated Prices" list.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Safe to run again: it updates names/prices instead of adding duplicates.
--
-- What it does:
--   1. Hides every existing product (the made-up placeholders).
--   2. Deletes the hidden ones that no order or sale uses. Any placeholder
--      already used in a test order stays in the database, just hidden,
--      so old orders still show their cake.
--   3. Adds the real products and their prices.
--
-- PRICES: only one price per item was given, so for now Regular, Returning
-- and Reseller all get that same price. Change them later in step 3 below
-- (or in Supabase > Table Editor > prices) once the discounts are decided.
--
-- To add more products later: add lines to the list in step 3 and run this
-- file again. sort_order sets the order of the buttons on the New order
-- screen (lower = first).
-- =====================================================================

-- 1. Hide everything that's there now.
update products set active = false;

-- 2. Delete hidden products that nothing points to (their prices go too).
delete from products p
where not p.active
  and not exists (select 1 from order_items oi where oi.product_id = p.id)
  and not exists (select 1 from sale_items si where si.product_id = p.id)
  and not exists (select 1 from stock_movements sm where sm.product_id = p.id);

-- 3. The real products: flavor, size, regular price, button order.
with menu (flavor, size, price, sort_order) as (
  values
    ('Chocolate Fudge',       '6"',               650, 10),
    ('Chocolate Fudge',       '8"',              1250, 11),
    ('Chocolate Fudge',       'Rectangle',       1750, 12),
    ('Mango',                 '7"',               600, 20),
    ('Mango',                 '8"',               950, 21),
    ('Ube de Leche',          '7"',               550, 30),
    ('Ube de Leche',          '8"',               800, 31),
    ('Yema Cheese',           '8"',               800, 40),
    ('Yema Cheese',           'Rectangle',       1200, 41),
    ('Ube Cheese',            '8"',               850, 50),
    ('Ube Cheese',            'Rectangle',       1250, 51),
    ('Christmas Cake',        '6"',               600, 60),
    ('Christmas Cake',        '8"',               880, 61),
    ('Strawberry Cheesecake', '6"',               650, 70),
    ('Strawberry Cheesecake', '8"',              1250, 71),
    ('Blueberry Cheesecake',  '6"',               650, 80),
    ('Blueberry Cheesecake',  '8"',              1250, 81),
    ('Revel Bar',             'Tray (70 pcs)',    800, 90),
    ('Revel Bar',             'Half tray (35 pcs)', 400, 91),
    ('Revel Bar',             'Kraft (10 pcs)',   130, 92),
    ('Brazos de Mercedes',    '750 ml',           150, 100),
    ('Brazos de Mercedes',    '3,200 ml',         550, 101)
),
saved as (
  insert into products (flavor, size, sort_order, active)
  select flavor, size, sort_order, true from menu
  on conflict (flavor, size) do update
    set sort_order = excluded.sort_order, active = true
  returning id, flavor, size
)
insert into prices (product_id, customer_type, price)
select s.id, t.customer_type, m.price
from saved s
join menu m on m.flavor = s.flavor and m.size = s.size
cross join (values ('regular'), ('returning'), ('reseller')) as t (customer_type)
on conflict (product_id, customer_type) do update set price = excluded.price;
