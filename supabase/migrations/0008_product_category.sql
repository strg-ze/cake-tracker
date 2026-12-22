-- =====================================================================
-- Each product is either a big cake or a tub, saved on the product itself
-- (before, the app guessed from the size name). This decides which tab it
-- shows in on Products, Stock and Sell, and the reseller 10-tub reminder.
-- Renaming a product doesn't change its category.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- =====================================================================
alter table products add column if not exists category text not null default 'cake'
  check (category in ('cake', 'tub'));

-- Mark the current tub items: size "Tub", plus Brazos 750 ml and
-- Revel Bar 10 pcs, which are on the tub price list.
update products set category = 'tub'
where size = 'Tub'
   or (flavor = 'Brazos de Mercedes' and size = '750 ml')
   or (flavor = 'Revel Bar' and size = 'Kraft (10 pcs)');
