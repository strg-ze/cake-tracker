-- =====================================================================
-- Adds "cancelled" as an order status, for the Cancel order button.
-- Run once in Supabase: SQL Editor > New query > paste > Run.
-- Cancelled orders are kept (not deleted), so they can be restored and
-- still show up in history.
-- =====================================================================
alter table orders drop constraint orders_status_check;
alter table orders add constraint orders_status_check
  check (status in ('confirmed', 'baking', 'ready', 'completed', 'cancelled'));
