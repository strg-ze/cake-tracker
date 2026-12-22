// In-store sale (walk-ins, Cakes in a Tub). No date, not on the day board.
// Tap items, pick the customer type, pick how they paid, Save.
// Saving records the sale, its payment, and takes the items out of stock.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { peso, todayPH } from "../lib/dates.js";
import { CUSTOMER_TYPES, METHODS, RESELLER_MIN_TUBS, isTub } from "../lib/constants.js";
import Layout from "../components/Layout.jsx";

export default function SellPage() {
  const [products, setProducts] = useState([]);
  const [prices, setPrices] = useState([]);
  const [stock, setStock] = useState({}); // product id -> on hand
  const [todaySales, setTodaySales] = useState([]);
  const [today] = useState(todayPH);
  const [reload, setReload] = useState(0);

  const [custType, setCustType] = useState("regular");
  const [cart, setCart] = useState([]); // { product, qty }
  const [method, setMethod] = useState("cash");
  const [cashGiven, setCashGiven] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null); // total of the sale just saved

  useEffect(() => {
    supabase
      .from("products")
      .select("id, flavor, size, category")
      .eq("active", true)
      .order("sort_order")
      .then(({ data, error }) => (error ? setError(error.message) : setProducts(data ?? [])));
    supabase
      .from("prices")
      .select("product_id, customer_type, price")
      .then(({ data }) => setPrices(data ?? []));
    supabase
      .from("inventory")
      .select("product_id, qty_on_hand")
      .then(({ data }) => setStock(Object.fromEntries((data ?? []).map((r) => [r.product_id, r.qty_on_hand]))));
    supabase
      .from("sales")
      .select("id, total, customer_type, created_at, sale_items ( qty, products ( flavor, size ) ), payments ( method )")
      .gte("created_at", `${today}T00:00:00+08:00`)
      .order("created_at", { ascending: false })
      .then(({ data }) => setTodaySales(data ?? []));
  }, [reload, today]);

  function priceOf(id) {
    const p = prices.find((x) => x.product_id === id && x.customer_type === custType);
    return p ? Number(p.price) : 0;
  }
  const total = cart.reduce((sum, i) => sum + i.qty * priceOf(i.product.id), 0);
  const tubCount = cart.filter((i) => isTub(i.product)).reduce((sum, i) => sum + i.qty, 0);
  const change = method === "cash" && Number(cashGiven) > total ? Number(cashGiven) - total : 0;

  function add(product, delta = 1) {
    setDone(null);
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (!existing) return delta > 0 ? [...prev, { product, qty: delta }] : prev;
      return prev
        .map((i) => (i === existing ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0);
    });
  }

  async function save() {
    if (cart.length === 0) return setError("Tap at least one item.");
    setSaving(true);
    setError(null);
    try {
      // 1. The sale
      const { data: sale, error: e1 } = await supabase
        .from("sales")
        .insert({ customer_type: custType, total })
        .select("id")
        .single();
      if (e1) throw e1;
      // 2. What was bought, at today's price
      const { error: e2 } = await supabase.from("sale_items").insert(
        cart.map((i) => ({ sale_id: sale.id, product_id: i.product.id, qty: i.qty, unit_price: priceOf(i.product.id) })),
      );
      if (e2) throw e2;
      // 3. The payment (in-store = paid in full)
      if (total > 0) {
        const { error: e3 } = await supabase
          .from("payments")
          .insert({ sale_id: sale.id, amount: total, method, type: "full" });
        if (e3) throw e3;
      }
      // 4. Take the items out of stock
      const { error: e4 } = await supabase.from("stock_movements").insert(
        cart.map((i) => ({ product_id: i.product.id, change: -i.qty, reason: "sold", sale_id: sale.id })),
      );
      if (e4) throw e4;

      setDone(total);
      setCart([]);
      setCashGiven("");
      setCustType("regular");
      setReload((n) => n + 1);
    } catch (e) {
      setError(`Couldn't save: ${e.message ?? e}`);
    } finally {
      setSaving(false);
    }
  }

  // Tubs first; other items only if some are in stock (e.g. a spare whole cake).
  const tubs = products.filter(isTub);
  const others = products.filter((p) => !isTub(p) && (stock[p.id] ?? 0) > 0);
  const qtyInCart = (id) => cart.find((i) => i.product.id === id)?.qty ?? 0;
  const todayTotal = todaySales.reduce((sum, s) => sum + Number(s.total), 0);

  const itemButton = (p) => {
    const inCart = qtyInCart(p.id);
    const left = (stock[p.id] ?? 0) - inCart;
    return (
      <button key={p.id} onClick={() => add(p)} className={`pill sell-item ${inCart ? "on" : ""}`}>
        {inCart > 0 && <span className="sell-count">{inCart}</span>}
        {p.flavor}
        {p.size !== "Tub" && <span className="small"> {p.size}</span>}
        <span className="pill-sub">
          {peso(priceOf(p.id))} · <span className={left <= 0 ? "red" : ""}>{left} left</span>
        </span>
      </button>
    );
  };

  return (
    <Layout>
      <main className="form">
        <header className="page-header">
          <h1>Sell (in-store)</h1>
        </header>

        {done !== null && <p className="ok-bar">Sold! {peso(done)} saved.</p>}

        <section className="field">
          <h2 className="field-label">Customer</h2>
          <div className="row">
            {CUSTOMER_TYPES.map((t) => (
              <button
                key={t.value}
                onClick={() => setCustType(t.value)}
                className={`pill grow ${custType === t.value ? "on" : ""}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        <section className="field">
          <h2 className="field-label">Cakes in a Tub</h2>
          {tubs.length === 0 && <p className="muted">No tub items yet. Run 0007 (see README).</p>}
          <div className="grid-2">{tubs.map(itemButton)}</div>
          {others.length > 0 && (
            <>
              <h2 className="field-label">Other cakes in stock</h2>
              <div className="grid-2">{others.map(itemButton)}</div>
            </>
          )}
        </section>

        {cart.length > 0 && (
          <section className="field">
            <h2 className="field-label">This sale</h2>
            {cart.map((i) => (
              <div key={i.product.id} className="item-row">
                <span className="grow">
                  {i.product.flavor} {i.product.size}
                  <span className="pill-sub">{peso(priceOf(i.product.id) * i.qty)}</span>
                </span>
                <button onClick={() => add(i.product, -1)} className="qty-btn" aria-label="One less">
                  −
                </button>
                <span className="qty">{i.qty}</span>
                <button onClick={() => add(i.product, 1)} className="qty-btn" aria-label="One more">
                  +
                </button>
              </div>
            ))}
            {custType === "reseller" && tubCount < RESELLER_MIN_TUBS && (
              <p className="warn-bar">
                Resellers need at least {RESELLER_MIN_TUBS} tubs. This sale has {tubCount}. You can still save it.
              </p>
            )}
          </section>
        )}

        <section className="field">
          <h2 className="field-label">Paid with</h2>
          <div className="row">
            {METHODS.map((m) => (
              <button key={m.value} onClick={() => setMethod(m.value)} className={`pill grow ${method === m.value ? "on" : ""}`}>
                {m.label}
              </button>
            ))}
          </div>
          {method === "cash" && (
            <div className="row center">
              <input
                type="number"
                inputMode="decimal"
                min="0"
                className="input"
                placeholder="Cash received (optional)"
                value={cashGiven}
                onChange={(e) => setCashGiven(e.target.value)}
              />
              {change > 0 && <span className="bold green nowrap">Change {peso(change)}</span>}
            </div>
          )}
        </section>

        <section className="product-group">
          <div className="row center">
            <h2 className="grow">Today</h2>
            <b>{peso(todayTotal)}</b>
          </div>
          {todaySales.length === 0 && <p className="muted">No in-store sales yet today.</p>}
          {todaySales.map((s) => (
            <div key={s.id} className="log-row">
              <span className="grow small">
                <span className="muted">
                  {new Date(s.created_at).toLocaleTimeString("en-US", {
                    timeZone: "Asia/Manila",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>{" "}
                · {s.sale_items.map((i) => `${i.qty}× ${i.products?.flavor}`).join(", ")}
                {s.customer_type !== "regular" && <span className="muted"> · {s.customer_type}</span>}
                {s.payments[0] && <span className="muted"> · {s.payments[0].method}</span>}
              </span>
              <b className="small">{peso(Number(s.total))}</b>
            </div>
          ))}
        </section>

        <div className="save-bar">
          {error && <p className="error-text">{error}</p>}
          <button onClick={save} disabled={saving || cart.length === 0} className="big-btn primary">
            {saving ? "Saving..." : `Save sale · ${peso(total)}`}
          </button>
        </div>
      </main>
    </Layout>
  );
}
