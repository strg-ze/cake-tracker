// Stock: extra finished cakes on hand (for walk-ins).
// Pre-order cakes don't go through here.
//
// Two tabs: Tubs and Big cakes. "Add baked cakes" opens a list where you
// set how many of each came out of the oven, then saves them all at once.
// Every change is saved as a "stock movement" (+3 baked, -1 sold, ...). The
// count shown is all movements added up (the inventory view in the
// database), so it can't drift. Today's list at the bottom shows every
// change, with Undo.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { useProfile } from "../lib/profile.js";
import { todayPH } from "../lib/dates.js";
import { WRITTEN_OFF_LABEL, REASON_LABEL, isTub } from "../lib/constants.js";
import Layout from "../components/Layout.jsx";

export default function StockPage() {
  const profile = useProfile();
  const isOwner = profile?.role === "owner";
  const [products, setProducts] = useState([]); // { id, flavor, size, active }
  const [qty, setQty] = useState({}); // product id -> on hand
  const [log, setLog] = useState([]); // today's movements
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("tubs"); // "tubs" or "cakes"
  const [adding, setAdding] = useState(null); // null, or { product id: how many baked }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [reload, setReload] = useState(0);
  const [today] = useState(todayPH);

  useEffect(() => {
    supabase
      .from("products")
      .select("id, flavor, size, category, active")
      .order("sort_order")
      .then(({ data, error }) => (error ? setError(error.message) : setProducts(data ?? [])));
    supabase
      .from("inventory")
      .select("product_id, qty_on_hand")
      .then(({ data }) => setQty(Object.fromEntries((data ?? []).map((r) => [r.product_id, r.qty_on_hand]))));
    // Today's entries, newest first. "+08:00" = Philippine time.
    supabase
      .from("stock_movements")
      .select("id, change, reason, created_at, created_by, sale_id, products ( flavor, size ), profiles ( name )")
      .gte("created_at", `${today}T00:00:00+08:00`)
      .order("created_at", { ascending: false })
      .then(({ data }) => setLog(data ?? []));
  }, [reload, today]);

  async function move(product, change, reason) {
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("stock_movements").insert({ product_id: product.id, change, reason });
    setBusy(false);
    if (error) return setError(error.message);
    setReload((n) => n + 1);
  }

  // Save every "baked" amount from the Add baked cakes list in one go.
  async function saveBaked() {
    const rows = Object.entries(adding)
      .map(([id, n]) => ({ product_id: Number(id), change: Number(n), reason: "baked" }))
      .filter((r) => Number.isInteger(r.change) && r.change > 0);
    if (rows.length === 0) return setAdding(null);
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("stock_movements").insert(rows);
    setBusy(false);
    if (error) return setError(error.message);
    setAdding(null);
    setReload((n) => n + 1);
  }

  function setBakedQty(id, value) {
    setAdding((prev) => ({ ...prev, [id]: value }));
  }

  function fixCount(product) {
    const now = qty[product.id] ?? 0;
    const typed = window.prompt(`How many ${product.flavor} ${product.size} are really on hand?`, String(now));
    if (typed === null) return;
    const real = Number(typed);
    if (!Number.isInteger(real) || real < 0) return setError("Type a whole number, like 3.");
    if (real !== now) move(product, real - now, "adjusted");
  }

  // Entries you're allowed to undo: your own (the owner: anyone's), and not
  // ones made by a Sell-screen sale (the sale itself would stay recorded).
  const canUndo = (m) => !m.sale_id && (isOwner || m.created_by === profile?.id);

  // "Undo all today": every entry from today you're allowed to undo.
  const undoable = log.filter(canUndo);

  function undoAll() {
    const who = isOwner ? "everyone's" : "your";
    if (!window.confirm(`Undo all ${undoable.length} of ${who} stock changes from today? This can't be taken back.`)) return;
    undo(undoable);
  }

  async function undo(entries) {
    setError(null);
    setBusy(true);
    const ids = entries.map((m) => m.id);
    const { error, count } = await supabase.from("stock_movements").delete({ count: "exact" }).in("id", ids);
    setBusy(false);
    if (error) return setError(error.message);
    // The database only lets you undo your own entries from the last day
    // (the owner can undo any). If it refused, nothing was deleted.
    if (count === 0) return setError("You can only undo your own entries from today.");
    setReload((n) => n + 1);
  }


  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = products.filter(
    (p) =>
      (p.active || (qty[p.id] ?? 0) !== 0) &&
      (tab === "tubs" ? isTub(p) : !isTub(p)) &&
      words.every((w) => `${p.flavor} ${p.size}`.toLowerCase().includes(w)),
  );
  const tabTotal = (tubs) =>
    products.filter((p) => isTub(p) === tubs).reduce((sum, p) => sum + (qty[p.id] ?? 0), 0);
  const bakedCount = adding ? Object.values(adding).reduce((sum, n) => sum + (Number(n) > 0 ? Number(n) : 0), 0) : 0;
  const total = Object.values(qty).reduce((a, b) => a + b, 0);

  return (
    <Layout>
      <main className="form">
        <header className="page-header">
          <h1>Stock</h1>
          <span className="muted">{total} on hand</span>
        </header>

        {error && (
          <p className="error-bar" onClick={() => setError(null)}>
            {error} (tap to hide)
          </p>
        )}

        <div className="tabs">
          <button className={`tab ${tab === "tubs" ? "on" : ""}`} onClick={() => setTab("tubs")}>
            Tubs ({tabTotal(true)})
          </button>
          <button className={`tab ${tab === "cakes" ? "on" : ""}`} onClick={() => setTab("cakes")}>
            Big cakes ({tabTotal(false)})
          </button>
        </div>

        <input
          type="search"
          className="input"
          placeholder="Search, e.g. mango 8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        {!adding && (
          <button className="big-btn primary" onClick={() => setAdding({})}>
            + Add baked cakes
          </button>
        )}
        {adding && (
          <p className="warn-bar">
            Set how many of each came out of the oven, then tap Save at the bottom. You can switch tabs.
          </p>
        )}

        <div className="stock-list">
          {adding &&
            shown.map((p) => {
              const v = adding[p.id] ?? "";
              const num = Number(v) || 0;
              return (
                <div key={p.id} className="item-row">
                  <span className="grow">
                    <b>{p.flavor}</b> <span className="muted">{p.size}</span>
                    <span className="pill-sub">{qty[p.id] ?? 0} on hand now</span>
                  </span>
                  <button className="qty-btn" aria-label="One less" onClick={() => setBakedQty(p.id, String(Math.max(0, num - 1)))}>
                    −
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min="0"
                    className="input qty-input"
                    placeholder="0"
                    value={v}
                    onChange={(e) => setBakedQty(p.id, e.target.value)}
                  />
                  <button className="qty-btn" aria-label="One more" onClick={() => setBakedQty(p.id, String(num + 1))}>
                    +
                  </button>
                </div>
              );
            })}
          {!adding && shown.map((p) => {
            const n = qty[p.id] ?? 0;
            return (
              <div key={p.id} className="stock-row">
                <div className="row center">
                  <span className="grow">
                    <b>{p.flavor}</b> <span className="muted">{p.size}</span>
                  </span>
                  <span className={`stock-qty ${n === 0 ? "zero" : ""}`}>{n}</span>
                </div>
                <div className="row">
                    <button disabled={busy || n <= 0} className="pill grow" onClick={() => move(p, -1, "sold")}>
                      − Sold
                    </button>
                    {/* Off stock without a sale: spoiled, family, given away. */}
                    <button disabled={busy || n <= 0} className="pill grow" onClick={() => move(p, -1, "written_off")}>
                      − {WRITTEN_OFF_LABEL}
                    </button>
                </div>
                {isOwner && (
                  <button className="link-btn left" onClick={() => fixCount(p)}>
                    Fix count
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {adding && (
          <div className="save-bar">
            <div className="row">
              <button className="big-btn outline" onClick={() => setAdding(null)}>
                Cancel
              </button>
              <button className="big-btn primary" disabled={busy || bakedCount === 0} onClick={saveBaked}>
                {busy ? "Saving..." : `Save ${bakedCount} baked`}
              </button>
            </div>
          </div>
        )}

        {/* Today's changes: a fold-out list (<details> opens/closes on tap, no code needed). */}
        <details className="product-group today-list">
          <summary>
            <h2>Today&apos;s changes ({log.length})</h2>
          </summary>
          {log.length === 0 && <p className="muted">Nothing yet today.</p>}
          {undoable.length > 0 && (
            // Undo all: clears today's stock changes in one go (asks first).
            <button className="big-btn outline" disabled={busy} onClick={undoAll}>
              ↩ Undo all today ({undoable.length})
            </button>
          )}
          {log.map((m) => (
            <div key={m.id} className="log-row">
              <span className="grow small">
                <span className="muted">
                  {new Date(m.created_at).toLocaleTimeString("en-US", {
                    timeZone: "Asia/Manila",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>{" "}
                · {m.products?.flavor} {m.products?.size} ·{" "}
                <b className={m.change > 0 ? "green" : "red"}>
                  {REASON_LABEL[m.reason]} {m.change > 0 ? `+${m.change}` : m.change}
                </b>
                {m.profiles?.name ? <span className="muted"> · {m.profiles.name}</span> : null}
              </span>
              {canUndo(m) && (
                <button className="link-btn" onClick={() => undo([m])}>
                  Undo
                </button>
              )}
            </div>
          ))}
        </details>
      </main>
    </Layout>
  );
}
