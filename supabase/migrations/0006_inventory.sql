-- =====================================================================
-- Inventory (finished cakes). Run once in Supabase: SQL Editor > New query
-- > paste > Run.
--
-- Stock = extra cakes on hand for walk-ins. Cakes baked for a pre-order
-- don't go through stock. Every change is a row in stock_movements;
-- the inventory view adds them up.
-- =====================================================================

-- 1. New reason "written_off": a cake taken off stock without a sale, for any
--    reason (spoiled, eaten by family, given away). One button in the app.
alter table stock_movements drop constraint stock_movements_reason_check;
alter table stock_movements add constraint stock_movements_reason_check
  check (reason in ('baked', 'sold', 'adjusted', 'spoiled', 'written_off', 'swapped'));

-- 2. Note for the stand-in feature. That feature was removed, so the app
--    doesn't use this column anymore. It's harmless to leave.
alter table orders add column if not exists fresh_bake_reason text;

-- 3. Undo: anyone may delete a stock entry they made themselves within the
--    last day (for mis-taps). The owner can still delete any entry.
drop policy if exists "undo own recent" on stock_movements;
create policy "undo own recent" on stock_movements for delete to authenticated
  using (created_by = auth.uid() and created_at > now() - interval '1 day');
