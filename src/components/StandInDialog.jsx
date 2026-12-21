// "Give a stand-in cake": the customer is here but their cake isn't ready,
// so they get another cake instead. It can come from:
//   - stock: stock goes down by 1, and this order is marked picked up with a
//     "fresh cake still needed" flag (bake one to put back in stock), or
//   - another customer's ready order: this order is marked picked up, and
//     that other order goes back to Confirmed, flagged "needs a fresh bake".
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { addDays, dayLabel, todayPH } from "../lib/dates.js";
import { boxLabels } from "../lib/labels.js";

export default function StandInDialog({ order, label, onClose, onDone }) {
  const [stock, setStock] = useState([]); // { product, qty }
  const [readyOrders, setReadyOrders] = useState([]); // with .label
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const today = todayPH();
    // Cakes in stock (only ones with at least 1).
    Promise.all([
      supabase.from("inventory").select("product_id, qty_on_hand").gt("qty_on_hand", 0),
      supabase.from("products").select("id, flavor, size").order("sort_order"),
    ]).then(([inv, prods]) => {
      const qty = Object.fromEntries((inv.data ?? []).map((r) => [r.product_id, r.qty_on_hand]));
      setStock((prods.data ?? []).filter((p) => qty[p.id] > 0).map((p) => ({ product: p, qty: qty[p.id] })));
    });
    // Other customers' Ready orders from yesterday to a week ahead. All orders
    // on those days are loaded so the box labels come out the same as on the board.
    supabase
      .from("orders")
      .select("id, due_date, status, customers ( name ), order_items ( qty, products ( flavor, size ) )")
      .gte("due_date", addDays(today, -1))
      .lte("due_date", addDays(today, 7))
      .then(({ data, error }) => {
        if (error) return setError(error.message);
        const labels = boxLabels(data ?? []);
        setReadyOrders(
          (data ?? [])
            .filter((o) => o.status === "ready" && o.id !== order.id)
            .map((o) => ({ ...o, label: labels.get(o.id) })),
        );
      });
  }, [order.id]);

  async function fromStock(product) {
    setBusy(true);
    const steps = [
      () =>
        supabase.from("stock_movements").insert({ product_id: product.id, change: -1, reason: "swapped", order_id: order.id }),
      () =>
        supabase
          .from("orders")
          .update({
            status: "completed",
            needs_fresh_bake: true,
            fresh_bake_reason: `Got ${product.flavor} ${product.size} from stock. Bake a fresh cake to put back.`,
          })
          .eq("id", order.id),
    ];
    await runSteps(steps);
  }

  async function fromOrder(other) {
    setBusy(true);
    const steps = [
      () => supabase.from("orders").update({ status: "completed" }).eq("id", order.id),
      () =>
        supabase
          .from("orders")
          .update({ status: "confirmed", needs_fresh_bake: true, fresh_bake_reason: `Its cake went to ${label}.` })
          .eq("id", other.id),
    ];
    await runSteps(steps);
  }

  async function runSteps(steps) {
    for (const step of steps) {
      const { error } = await step();
      if (error) {
        setBusy(false);
        return setError(error.message);
      }
    }
    onDone();
  }

  return (
    // The dark background; tapping it closes the dialog.
    <div className="overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="row center">
          <h2 className="grow">Stand-in for {label}</h2>
          <button className="pill" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {error && <p className="error-text">{error}</p>}

        <h3 className="field-label">From stock</h3>
        {stock.length === 0 && <p className="muted small">No cakes in stock.</p>}
        <div className="grid-2">
          {stock.map(({ product, qty }) => (
            <button key={product.id} disabled={busy} className="pill" onClick={() => fromStock(product)}>
              {product.flavor} {product.size}
              <span className="pill-sub">{qty} in stock</span>
            </button>
          ))}
        </div>

        <h3 className="field-label">From another customer's ready cake</h3>
        {readyOrders.length === 0 && <p className="muted small">No other orders are Ready.</p>}
        {readyOrders.map((o) => (
          <button key={o.id} disabled={busy} className="pill left-text" onClick={() => fromOrder(o)}>
            {o.label} <span className="muted small">· {dayLabel(o.due_date)}</span>
            <span className="pill-sub">
              {o.order_items.map((i) => `${i.qty}× ${i.products?.flavor} ${i.products?.size}`).join(", ")}
            </span>
          </button>
        ))}
        <p className="muted small">
          This order will be marked picked up. A cake from stock gets flagged to bake again for stock. A cake
          from another order sends that order back to Confirmed so it gets baked again.
        </p>
      </div>
    </div>
  );
}
