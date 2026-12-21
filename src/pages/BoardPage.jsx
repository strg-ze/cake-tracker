// The Orders screen:
//   1. Stat tiles (orders today, orders this month, cakes in stock)
//   2. Status tabs (All / Confirmed / Baking / Ready / Done / Cancelled)
//   3. Three day columns side by side, each with its order cards.
// Tap the dark button on a card to move it along:
// Confirmed -> Baking -> Ready -> Done.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { addDays, dayLabel, monthName, monthRange, peso, timeLabel, todayPH } from "../lib/dates.js";
import { NEXT_ACTION, STATUSES, STATUS_LABEL } from "../lib/constants.js";
import Layout from "../components/Layout.jsx";
import { boxLabels } from "../lib/labels.js";
import StandInDialog from "../components/StandInDialog.jsx";

const DAYS_SHOWN = 3;
const TABS = ["all", ...STATUSES, "cancelled"];

// What we ask Supabase for. The nested parts (customers(...), order_items(...))
// follow the links between tables, so one request brings back everything a card needs.
const ORDER_FIELDS = `
  id, order_no, due_date, time_slot, due_time, fulfillment, area, address,
  theme, dedication, notes, status, needs_fresh_bake, fresh_bake_reason,
  customers ( name, type ),
  order_items ( qty, unit_price, product_id, products ( flavor, size ) ),
  payments ( amount )
`;

export default function BoardPage() {
  const [today] = useState(todayPH);
  const [start, setStart] = useState(today); // first day shown
  const [tab, setTab] = useState("all");
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState({ today: null, month: null, stock: null });
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null); // order whose button is saving
  const [refresh, setRefresh] = useState(0);
  const [standInFor, setStandInFor] = useState(null); // order getting a stand-in cake

  // Refresh every 30 seconds so the helper's tablet sees new orders too.
  useEffect(() => {
    const id = setInterval(() => setRefresh((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  // Load the orders for the days on screen. Runs again when you change days,
  // when the 30-second refresh ticks, or after a status change.
  useEffect(() => {
    let cancelled = false; // ignore old answers if the days changed meanwhile
    supabase
      .from("orders")
      .select(ORDER_FIELDS)
      .gte("due_date", start)
      .lte("due_date", addDays(start, DAYS_SHOWN - 1))
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setError(error.message);
        else setOrders(data ?? []);
      });
    return () => {
      cancelled = true;
    };
  }, [start, refresh]);

  // The numbers in the tiles. { count: "exact", head: true } asks Supabase
  // for just the count, not the rows, so it's quick.
  useEffect(() => {
    const [monthStart, nextMonth] = monthRange(today);
    const countOrders = (from, to) =>
      supabase
        .from("orders")
        .select("id", { count: "exact", head: true })
        .neq("status", "cancelled")
        .gte("due_date", from)
        .lt("due_date", to);

    Promise.all([
      countOrders(today, addDays(today, 1)),
      countOrders(monthStart, nextMonth),
      // Stock comes from the inventory view (empty until phase 2).
      supabase.from("inventory").select("qty_on_hand"),
    ]).then(([t, m, inv]) => {
      setStats({
        today: t.count ?? 0,
        month: m.count ?? 0,
        stock: (inv.data ?? []).reduce((sum, r) => sum + r.qty_on_hand, 0),
      });
    });
  }, [today, refresh]);

  async function setStatus(order, status) {
    if (status === "cancelled" && !window.confirm(`Cancel the order for ${order.customers?.name ?? "this customer"}?`)) return;
    const changes = { status };
    // An order that lost its cake to a stand-in is fixed once it's Ready again.
    if (status === "ready" && order.needs_fresh_bake && order.status !== "completed") {
      changes.needs_fresh_bake = false;
      changes.fresh_bake_reason = null;
    }
    setBusyId(order.id);
    const { error } = await supabase.from("orders").update(changes).eq("id", order.id);
    setBusyId(null);
    if (error) return setError(error.message);
    // Update this card right away, then refresh the tiles too.
    setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, ...changes } : o)));
    if (status === "cancelled" || order.status === "cancelled") setRefresh((n) => n + 1);
  }

  // A picked-up order got a cake from stock; the fresh cake is now baked,
  // so it goes into stock and the flag is cleared.
  async function freshBaked(order) {
    setBusyId(order.id);
    setError(null);
    const { error } = await supabase.from("stock_movements").insert(
      order.order_items.map((i) => ({ product_id: i.product_id, change: i.qty, reason: "baked", order_id: order.id })),
    );
    const { error: err2 } = error
      ? { error }
      : await supabase.from("orders").update({ needs_fresh_bake: false, fresh_bake_reason: null }).eq("id", order.id);
    setBusyId(null);
    if (err2) return setError(err2.message);
    setRefresh((n) => n + 1);
  }

  const days = Array.from({ length: DAYS_SHOWN }, (_, i) => addDays(start, i));
  const labels = boxLabels(orders); // order id -> "M. Santos"
  const countFor = (t) =>
    t === "all" ? orders.filter((o) => o.status !== "cancelled").length : orders.filter((o) => o.status === t).length;
  const shown = (o) => (tab === "all" ? o.status !== "cancelled" : o.status === tab);

  return (
    <Layout>
      <header className="page-header">
        <h1>Orders</h1>
        <div className="day-nav">
          <button onClick={() => setStart(addDays(start, -1))} className="ghost-btn" aria-label="Earlier day">
            ◀
          </button>
          <button onClick={() => setStart(today)} className="ghost-btn">
            Today
          </button>
          <button onClick={() => setStart(addDays(start, 1))} className="ghost-btn" aria-label="Later day">
            ▶
          </button>
        </div>
      </header>

      {error && (
        <p className="error-bar" onClick={() => setError(null)}>
          {error} (tap to hide)
        </p>
      )}

      <div className="tiles">
        <Tile label="Orders today" value={stats.today} />
        <Tile label={`Orders in ${monthName(today)}`} value={stats.month} />
        <Tile label="Cakes in stock" value={stats.stock} />
      </div>

      {/* Status tabs. The counts are for the 3 days on screen. */}
      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`tab ${t} ${tab === t ? "on" : ""}`}>
            {t === "all" ? "All" : STATUS_LABEL[t]} ({countFor(t)})
          </button>
        ))}
      </div>

      <div className="columns">
        {days.map((day) => {
          const dayOrders = orders.filter((o) => o.due_date === day && shown(o)).sort(compareOrders);
          return (
            <section key={day} className="column">
              <h2 className="column-head">
                {day === today ? "Today · " : day === addDays(today, 1) ? "Tomorrow · " : ""}
                {dayLabel(day)}
                <span className="muted"> ({dayOrders.length})</span>
              </h2>
              {dayOrders.length === 0 && <p className="muted empty">No orders</p>}
              {dayOrders.map((o) => (
                <OrderCard
                  key={o.id}
                  order={o}
                  label={labels.get(o.id)}
                  busy={busyId === o.id}
                  onStatus={setStatus}
                  onStandIn={() => setStandInFor(o)}
                  onFreshBaked={freshBaked}
                />
              ))}
            </section>
          );
        })}
      </div>

      {standInFor && (
        <StandInDialog
          order={standInFor}
          label={labels.get(standInFor.id)}
          onClose={() => setStandInFor(null)}
          onDone={() => {
            setStandInFor(null);
            setRefresh((n) => n + 1);
          }}
        />
      )}
    </Layout>
  );
}

function Tile({ label, value, note }) {
  return (
    <div className="tile">
      <p className="tile-label">{label}</p>
      <p className="tile-value">{value ?? "…"}</p>
      {note && <p className="tile-note">{note}</p>}
    </div>
  );
}

// Order within a day: unfinished first, then morning before afternoon,
// then exact time (if any), then the order they were entered.
function compareOrders(a, b) {
  const done = Number(a.status === "completed") - Number(b.status === "completed");
  if (done) return done;
  const slot = Number(a.time_slot === "afternoon") - Number(b.time_slot === "afternoon");
  if (slot) return slot;
  const time = (a.due_time ?? "99").localeCompare(b.due_time ?? "99");
  if (time) return time;
  return a.id - b.id;
}

function OrderCard({ order: o, label, busy, onStatus, onStandIn, onFreshBaked }) {
  const total = o.order_items.reduce((sum, i) => sum + i.qty * Number(i.unit_price), 0);
  const paid = o.payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const balance = total - paid;
  const isCancelled = o.status === "cancelled";
  const step = STATUSES.indexOf(o.status);
  const next = isCancelled ? null : STATUSES[step + 1];
  const prev = isCancelled ? null : STATUSES[step - 1];
  const isDelivery = o.fulfillment === "delivery";
  const cakeCount = o.order_items.reduce((sum, i) => sum + i.qty, 0);

  return (
    // The card's colour comes from its status: see .card.baking etc. in index.css
    <article className={`card ${o.status} ${o.needs_fresh_bake ? "flagged" : ""}`}>
      <div className="card-top">
        {/* What to write on the box. Big so it's easy to match. */}
        <span className="order-no">{label}</span>
        <span className={`badge ${o.status}`}>{STATUS_LABEL[o.status]}</span>
      </div>

      <div className="chips">
        <span className={`chip ${isDelivery ? "delivery" : "pickup"}`}>
          {isDelivery ? "🚚 Delivery" : "🏠 Pickup"}
        </span>
        <span className="chip">
          {o.due_time ? timeLabel(o.due_time) : o.time_slot === "morning" ? "Morning" : "Afternoon"}
        </span>
        {isDelivery && o.area && <span className="chip">{o.area}</span>}
      </div>

      <p className="customer">
        {o.customers?.name ?? "No name"}
        {o.customers && o.customers.type !== "regular" && (
          <span className="muted small"> · {o.customers.type}</span>
        )}
      </p>

      <p className="muted small">
        {cakeCount} cake{cakeCount === 1 ? "" : "s"}
      </p>
      <ul className="cakes">
        {o.order_items.map((i, n) => (
          <li key={n}>
            {i.qty}× {i.products?.flavor} <span className="muted">{i.products?.size}</span>
          </li>
        ))}
      </ul>

      {isDelivery && o.address && <p className="small muted">📍 {o.address}</p>}
      {o.theme && <p className="small">Theme: {o.theme}</p>}
      {o.dedication && <p className="small italic">“{o.dedication}”</p>}
      {o.notes && <p className="small muted">Note: {o.notes}</p>}
      {o.needs_fresh_bake && (
        <div className="fresh-bake">
          <p className="small bold red">Needs a fresh bake</p>
          {o.fresh_bake_reason && <p className="small">{o.fresh_bake_reason}</p>}
          {/* Stock stand-in: the order is done, the fresh cake goes to stock. */}
          {o.status === "completed" && (
            <button disabled={busy} className="next-btn" onClick={() => onFreshBaked(o)}>
              Fresh cake baked → stock
            </button>
          )}
        </div>
      )}

      <div className="total-row">
        <span>Total</span>
        <span className="bold">{peso(total)}</span>
      </div>
      <p className={`small bold ${balance > 0 ? "red" : "green"}`}>
        {balance > 0 ? `Balance ${peso(balance)}${paid > 0 ? ` (paid ${peso(paid)})` : ""}` : "Fully paid"}
      </p>

      <div className="card-actions">
        {prev && (
          <button
            disabled={busy}
            onClick={() => onStatus(o, prev)}
            className="undo-btn"
            aria-label={`Move back to ${STATUS_LABEL[prev]}`}
            title={`Back to ${STATUS_LABEL[prev]}`}
          >
            ↩
          </button>
        )}
        {next && (
          <button disabled={busy} onClick={() => onStatus(o, next)} className="next-btn">
            {NEXT_ACTION[o.status]}
          </button>
        )}
        {o.status === "completed" && <span className="done-label">✓ Done</span>}
      </div>
      {(o.status === "confirmed" || o.status === "baking") && (
        <button disabled={busy} onClick={onStandIn} className="standin-btn">
          Customer is here, cake not ready: give a stand-in
        </button>
      )}
      {!isCancelled && o.status !== "completed" && (
        <button disabled={busy} onClick={() => onStatus(o, "cancelled")} className="cancel-btn">
          Cancel order
        </button>
      )}
      {isCancelled && (
        <button disabled={busy} onClick={() => onStatus(o, "confirmed")} className="cancel-btn">
          Restore order
        </button>
      )}
    </article>
  );
}
