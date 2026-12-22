// Summary: how many cakes were sold and for how much, by day, week or month.
//
// What counts as sold:
//   - Pre-orders marked Done, counted on their pickup/delivery day, at the
//     order's price. Cancelled orders never count.
//   - In-store sales from the Sell screen, at the price charged.
//   - "− Sold" taps on the Stock page (sales made outside the app). These
//     add to the cake count but not to the pesos, since they have no price.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { useProfile } from "../lib/profile.js";
import { peso, periodLabel, periodRange, shiftPeriod, todayPH } from "../lib/dates.js";
import { SUMMARY_OWNER_ONLY } from "../lib/constants.js";
import Layout from "../components/Layout.jsx";

const KINDS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

export default function SummaryPage() {
  const profile = useProfile();
  const [today] = useState(todayPH);
  const [kind, setKind] = useState("day");
  const [anchor, setAnchor] = useState(today); // any day inside the period shown
  const [data, setData] = useState(null); // { orders, sales, manual }
  const [error, setError] = useState(null);

  const [from, to] = periodRange(kind, anchor);

  useEffect(() => {
    let cancelled = false;
    // Times are in Philippine time (+08:00), so "today" means a Manila day.
    const fromTime = `${from}T00:00:00+08:00`;
    const toTime = `${to}T00:00:00+08:00`;
    Promise.all([
      supabase
        .from("orders")
        .select("id, order_items ( qty, unit_price, products ( flavor, size ) )")
        .eq("status", "completed")
        .gte("due_date", from)
        .lt("due_date", to),
      supabase
        .from("sales")
        .select("id, sale_items ( qty, unit_price, products ( flavor, size ) )")
        .gte("created_at", fromTime)
        .lt("created_at", toTime),
      supabase
        .from("stock_movements")
        .select("change, products ( flavor, size )")
        .eq("reason", "sold")
        .is("sale_id", null) // Sell-screen sales are already counted above
        .gte("created_at", fromTime)
        .lt("created_at", toTime),
    ]).then(([o, s, m]) => {
      if (cancelled) return;
      const err = o.error || s.error || m.error;
      if (err) return setError(err.message);
      setData({ orders: o.data ?? [], sales: s.data ?? [], manual: m.data ?? [] });
    });
    return () => {
      cancelled = true;
    };
  }, [from, to]);

  if (SUMMARY_OWNER_ONLY && profile && profile.role !== "owner") {
    return (
      <Layout>
        <p className="muted">Only the owner can see the summary.</p>
      </Layout>
    );
  }

  // Add everything up.
  const best = new Map(); // "Mango 8"" -> { name, qty, pesos }
  const count = (product, qty, price) => {
    const name = product ? `${product.flavor} ${product.size}` : "Unknown";
    const row = best.get(name) ?? { name, qty: 0, pesos: 0 };
    row.qty += qty;
    row.pesos += qty * price;
    best.set(name, row);
  };
  let preCakes = 0, prePesos = 0, inCakes = 0, inPesos = 0, manualCakes = 0;
  for (const o of data?.orders ?? [])
    for (const i of o.order_items) {
      preCakes += i.qty;
      prePesos += i.qty * Number(i.unit_price);
      count(i.products, i.qty, Number(i.unit_price));
    }
  for (const s of data?.sales ?? [])
    for (const i of s.sale_items) {
      inCakes += i.qty;
      inPesos += i.qty * Number(i.unit_price);
      count(i.products, i.qty, Number(i.unit_price));
    }
  for (const m of data?.manual ?? []) {
    manualCakes += -m.change;
    count(m.products, -m.change, 0);
  }
  const bestSellers = [...best.values()].sort((a, b) => b.qty - a.qty || b.pesos - a.pesos);
  const isCurrent = from <= today && today < to;

  return (
    <Layout>
      <main className="form">
        <header className="page-header">
          <h1>Summary</h1>
        </header>

        <div className="tabs">
          {KINDS.map((k) => (
            <button key={k.value} className={`tab ${kind === k.value ? "on" : ""}`} onClick={() => setKind(k.value)}>
              {k.label}
            </button>
          ))}
        </div>

        <div className="row center">
          <button className="ghost-btn" onClick={() => setAnchor(shiftPeriod(kind, anchor, -1))} aria-label="Earlier">
            ◀
          </button>
          <h2 className="grow period-label">
            {periodLabel(kind, anchor)}
            {isCurrent && <span className="muted small"> · {kind === "day" ? "today" : `this ${kind}`}</span>}
          </h2>
          <button className="ghost-btn" onClick={() => setAnchor(shiftPeriod(kind, anchor, 1))} aria-label="Later">
            ▶
          </button>
        </div>
        {!isCurrent && (
          <button className="link-btn left" onClick={() => setAnchor(today)}>
            Back to {kind === "day" ? "today" : `this ${kind}`}
          </button>
        )}

        {error && <p className="error-bar">{error}</p>}
        {!data && !error && <p className="muted">Loading...</p>}

        {data && (
          <>
            <div className="tiles two">
              <div className="tile">
                <p className="tile-label">Cakes sold</p>
                <p className="tile-value">{preCakes + inCakes + manualCakes}</p>
              </div>
              <div className="tile">
                <p className="tile-label">Sales</p>
                <p className="tile-value">{peso(prePesos + inPesos)}</p>
              </div>
            </div>

            <div className="product-group">
              <div className="row center">
                <span className="grow">Pre-orders (done)</span>
                <span className="muted">{preCakes} cakes</span>
                <b className="money">{peso(prePesos)}</b>
              </div>
              <div className="row center">
                <span className="grow">In-store (Sell)</span>
                <span className="muted">{inCakes} cakes</span>
                <b className="money">{peso(inPesos)}</b>
              </div>
              {manualCakes > 0 && (
                <div className="row center">
                  <span className="grow">
                    Sold from Stock page<span className="pill-sub">no price recorded</span>
                  </span>
                  <span className="muted">{manualCakes} cakes</span>
                  <b className="money">–</b>
                </div>
              )}
            </div>

            <section className="product-group">
              <h2>Best sellers</h2>
              {bestSellers.length === 0 && <p className="muted">Nothing sold {kind === "day" ? "this day" : `this ${kind}`}.</p>}
              {bestSellers.map((b, n) => (
                <div key={b.name} className="log-row">
                  <span className="rank">{n + 1}</span>
                  <span className="grow">{b.name}</span>
                  <b>{b.qty}</b>
                  <span className="muted small money">{b.pesos > 0 ? peso(b.pesos) : ""}</span>
                </div>
              ))}
            </section>

            <p className="small muted">
              Pre-orders count once they're marked Done, on their pickup/delivery day. Cancelled orders don't count.
            </p>
          </>
        )}
      </main>
    </Layout>
  );
}
