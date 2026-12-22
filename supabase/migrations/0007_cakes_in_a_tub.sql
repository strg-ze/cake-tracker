-- =====================================================================
-- Cakes in a Tub (from the "Updated Prices" and "Reseller Price List" cards).
-- Run once in Supabase: SQL Editor > New query > paste > Run.
--
-- Only ADDS the tub items. It doesn't touch the big cakes, doesn't hide
-- anything, and doesn't overwrite prices changed on the Products page,
-- except the two reseller prices in step 2.
-- Returning customers pay the regular price.
-- =====================================================================

-- 1. New tub items: name, regular price, reseller price, button order.
with tub (flavor, regular, reseller, sort_order) as (
  values
    ('Choco',              160, 150, 200),
    ('Mini Cake',           85,  70, 201),
    ('Yema Cake',          130, 110, 202),
    ('Ube Yema Cheese',    140, 120, 203),
    ('Leche Flan',         130, 120, 204),
    ('Ube de Leche',       150, 130,  32),  -- next to the big Ube de Leche cakes
    ('Mud Cake',           150, 140, 205),
    ('Cloud Cake',         130, 120, 206),
    ('Choco Banana Loaf',  170, 140, 207),
    ('Banana Loaf (Plain)', 150, 130, 208)
),
added as (
  insert into products (flavor, size, sort_order)
  select flavor, 'Tub', sort_order from tub
  on conflict (flavor, size) do nothing      -- already there: leave it alone
  returning id, flavor
)
insert into prices (product_id, customer_type, price)
select a.id, t.customer_type,
       case t.customer_type when 'reseller' then tub.reseller else tub.regular end
from added a
join tub on tub.flavor = a.flavor
cross join (values ('regular'), ('returning'), ('reseller')) as t (customer_type)
on conflict (product_id, customer_type) do nothing;

-- 2. Brazos (750 ml) and Revel Bar (10 pcs) are already on the menu at the
--    same regular price as the tub list, so just set their reseller price.
update prices set price = 150
where customer_type = 'reseller'
  and product_id = (select id from products where flavor = 'Brazos de Mercedes' and size = '750 ml');
update prices set price = 120
where customer_type = 'reseller'
  and product_id = (select id from products where flavor = 'Revel Bar' and size = 'Kraft (10 pcs)');
