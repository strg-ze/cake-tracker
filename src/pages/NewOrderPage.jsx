// Quick order entry. Everything is big tap-buttons except the customer name,
// theme and dedication. Aim: one order in about 30 seconds.
//
// Typing a name shows matching saved customers. Tapping one fills in their
// type, phone, pickup/delivery, area and address; all can still be changed.
//
// Saving does 4 small steps: add or update the customer, add the order (the
// database also gives it a number, which is no longer shown), add the cakes,
// and add the downpayment if there was one. Then it shows the box label.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { supabase } from "../lib/supabase.js";
import { addDays, dayLabel, peso, todayPH } from "../lib/dates.js";
import { AREAS, CUSTOMER_TYPES, METHODS, RESELLER_MIN_TUBS, TUBS_IN_PREORDERS, isTub } from "../lib/constants.js";
import Layout from "../components/Layout.jsx";
import { boxLabels } from "../lib/labels.js";

const CUSTOMER_FIELDS = "id, name, type, phone, fulfillment, area, address";

export default function NewOrderPage() {
  // Data from the database
  const [products, setProducts] = useState([]); // { id, flavor, size, sort_order }
  const [prices, setPrices] = useState([]); // { product_id, customer_type, price }
  const [customers, setCustomers] = useState([]); // { id, name, type, phone, fulfillment, area, address }
  const [today] = useState(todayPH);

  // The form
  const [name, setName] = useState("");
  const [custType, setCustType] = useState("regular");
  const [phone, setPhone] = useState("");
  const [customerId, setCustomerId] = useState(null); // set when a saved customer is picked
  const [showMatches, setShowMatches] = useState(false);
  const [flavor, setFlavor] = useState(null); // flavor tapped, waiting for a size
  const [items, setItems] = useState([]); // { product, qty }
  const [dueDate, setDueDate] = useState(today);
  const [slot, setSlot] = useState("morning");
  const [exactTime, setExactTime] = useState("");
  const [fulfillment, setFulfillment] = useState("pickup");
  const [area, setArea] = useState(AREAS[0]);
  const [otherArea, setOtherArea] = useState("");
  const [address, setAddress] = useState("");
  const [theme, setTheme] = useState("");
  const [dedication, setDedication] = useState("");
  const [notes, setNotes] = useState("");
  const [paid, setPaid] = useState("");
  const [method, setMethod] = useState("gcash");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [savedNo, setSavedNo] = useState(null); // the box label after saving

  // Load cakes, prices and saved customers once, when the page opens.
  useEffect(() => {
    supabase
      .from("products")
      .select("id, flavor, size, category, sort_order")
      .eq("active", true)
      .order("sort_order")
      .then(({ data, error }) => {
        if (error) return setError(error.message);
        // Tubs are sold on the Sell screen, unless TUBS_IN_PREORDERS is on.
        setProducts((data ?? []).filter((p) => TUBS_IN_PREORDERS || !isTub(p)));
      });
    supabase
      .from("prices")
      .select("product_id, customer_type, price")
      .then(({ data }) => setPrices(data ?? []));
    supabase
      .from("customers")
      .select(CUSTOMER_FIELDS)
      .order("name")
      .then(({ data }) => setCustomers(data ?? []));
  }, []);

  // Flavors in the order they first appear (products are sorted by sort_order).
  const flavors = [...new Set(products.map((p) => p.flavor))];

  function priceOf(productId) {
    const p = prices.find((x) => x.product_id === productId && x.customer_type === custType);
    return p ? Number(p.price) : 0;
  }
  const total = items.reduce((sum, i) => sum + i.qty * priceOf(i.product.id), 0);
  const tubCount = items.filter((i) => isTub(i.product)).reduce((sum, i) => sum + i.qty, 0);
  // Reminder only (saving still works): resellers need at least 10 tubs.
  const tubsShort = custType === "reseller" && tubCount > 0 && tubCount < RESELLER_MIN_TUBS;

  // Tap a flavor: if it comes in only one size (like the tubs), add it
  // straight away; otherwise show its sizes.
  function tapFlavor(f) {
    const sizes = products.filter((p) => p.flavor === f);
    if (sizes.length === 1) return addCake(sizes[0]);
    setFlavor(flavor === f ? null : f);
  }

  const findCustomer = (n) => customers.find((c) => c.name.toLowerCase() === n.trim().toLowerCase());

  // Saved customers whose name contains what's typed (up to 6).
  const typed = name.trim().toLowerCase();
  const matches =
    typed && !customerId ? customers.filter((c) => c.name.toLowerCase().includes(typed)).slice(0, 6) : [];

  function onNameChange(value) {
    setName(value);
    setCustomerId(null); // typing again means it's not the picked customer anymore
    setShowMatches(true);
  }

  // Fill the form with a saved customer's details. Everything stays editable.
  function pickCustomer(c) {
    setName(c.name);
    setCustomerId(c.id);
    setShowMatches(false);
    setCustType(c.type);
    setPhone(c.phone ?? "");
    if (c.fulfillment) setFulfillment(c.fulfillment);
    if (c.area) {
      if (AREAS.includes(c.area)) {
        setArea(c.area);
      } else {
        setArea("Other");
        setOtherArea(c.area);
      }
    }
    setAddress(c.address ?? "");
  }

  function addCake(product) {
    setItems((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) return prev.map((i) => (i === existing ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product, qty: 1 }];
    });
    setFlavor(null);
  }

  function changeQty(productId, delta) {
    setItems((prev) =>
      prev
        .map((i) => (i.product.id === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0),
    );
  }

  function reset() {
    setName("");
    setCustomerId(null);
    setPhone("");
    setCustType("regular");
    setItems([]);
    setFlavor(null);
    setDueDate(today);
    setSlot("morning");
    setExactTime("");
    setFulfillment("pickup");
    setArea(AREAS[0]);
    setOtherArea("");
    setAddress("");
    setTheme("");
    setDedication("");
    setNotes("");
    setPaid("");
    setSavedNo(null);
    window.scrollTo(0, 0);
  }

  async function save() {
    if (!name.trim()) return setError("Type the customer's name.");
    if (items.length === 0) return setError("Pick at least one cake.");
    if (!dueDate) return setError("Pick a date.");
    const paidAmount = Number(paid) || 0;
    setSaving(true);
    setError(null);

    try {
      // 1. Customer: save their details as entered on this order, so next
      // time they're filled in. Update the picked (or same-name) customer,
      // otherwise add a new one.
      const orderArea = area === "Other" ? otherArea.trim() || "Other" : area;
      const details = {
        name: name.trim(),
        type: custType,
        phone: phone.trim() || null,
        fulfillment,
        // Keep their saved address when this one is a pickup.
        ...(fulfillment === "delivery" ? { area: orderArea, address: address.trim() || null } : {}),
      };
      const existing = customers.find((c) => c.id === customerId) ?? findCustomer(name);
      const { data: customer, error: custErr } = existing
        ? await supabase.from("customers").update(details).eq("id", existing.id).select(CUSTOMER_FIELDS).single()
        : await supabase.from("customers").insert(details).select(CUSTOMER_FIELDS).single();
      if (custErr) throw custErr;
      setCustomers((prev) => [...prev.filter((c) => c.id !== customer.id), customer]);

      // 2. The order.
      const { data: order, error: orderErr } = await supabase
        .from("orders")
        .insert({
          customer_id: customer.id,
          due_date: dueDate,
          time_slot: slot,
          due_time: exactTime || null,
          fulfillment,
          area: fulfillment === "delivery" ? orderArea : null,
          address: fulfillment === "delivery" ? address.trim() || null : null,
          theme: theme.trim() || null,
          dedication: dedication.trim() || null,
          notes: notes.trim() || null,
        })
        .select("id")
        .single();
      if (orderErr) throw orderErr;

      // 3. The cakes, with today's price saved on each line.
      const { error: itemsErr } = await supabase.from("order_items").insert(
        items.map((i) => ({
          order_id: order.id,
          product_id: i.product.id,
          qty: i.qty,
          unit_price: priceOf(i.product.id),
        })),
      );
      if (itemsErr) throw itemsErr;

      // 4. Downpayment (or full payment), if the customer sent money.
      if (paidAmount > 0) {
        const { error: payErr } = await supabase.from("payments").insert({
          order_id: order.id,
          amount: paidAmount,
          method,
          type: paidAmount >= total ? "full" : "downpayment",
        });
        if (payErr) throw payErr;
      }

      // 5. Work out the box label ("M. Santos"), checking the other orders
      // that day in case someone else has the same label.
      const { data: sameDay } = await supabase
        .from("orders")
        .select("id, due_date, customers ( name )")
        .eq("due_date", dueDate);
      setSavedNo(boxLabels(sameDay ?? []).get(order.id) ?? name.trim());
    } catch (e) {
      setError(`Couldn't save: ${e.message ?? e}`);
    } finally {
      setSaving(false);
    }
  }

  // After saving: show the order number huge, so it gets written on the box.
  if (savedNo) {
    return (
      <Layout>
        <div className="saved">
          <p className="big-text">Saved! Write this on the box:</p>
          <p className="saved-no">{savedNo}</p>
          <button onClick={reset} className="big-btn primary">
            + Another order
          </button>
          <Link to="/" className="big-btn outline">
            Back to orders
          </Link>
        </div>
      </Layout>
    );
  }

  const sizesForFlavor = flavor ? products.filter((p) => p.flavor === flavor) : [];
  const quickDays = Array.from({ length: 7 }, (_, i) => addDays(today, i));

  return (
    <Layout>
      <main className="form">
        <header className="page-header">
          <h1>Pre-order</h1>
        </header>

        <Field label="Customer">
          <div className="suggest-wrap">
            <input
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              onFocus={() => setShowMatches(true)}
              placeholder="Name (as on Messenger)"
              className="input"
              autoComplete="off"
            />
            {/* Matching saved customers. Tap one to fill in their details. */}
            {showMatches && matches.length > 0 && (
              <ul className="suggestions">
                {matches.map((c) => (
                  <li key={c.id}>
                    <button type="button" onClick={() => pickCustomer(c)}>
                      <b>{c.name}</b>
                      <span className="muted small">
                        {" "}
                        · {c.type}
                        {c.area ? ` · ${c.area}` : ""}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {customerId ? (
            <p className="small green">Saved customer: details filled in below. Change anything you need.</p>
          ) : (
            name.trim() && matches.length === 0 && <p className="small muted">New customer: they'll be saved with this order.</p>
          )}
          <Choice options={CUSTOMER_TYPES} value={custType} onChange={setCustType} />
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="Phone (optional)"
            className="input"
          />
        </Field>

        {/* Cakes: tap a flavor, then a size. Repeat for more cakes. */}
        <Field label="Cake">
          {products.length === 0 && (
            <p className="muted">No cakes yet. Run the products SQL (see README).</p>
          )}
          <div className="grid-2">
            {flavors.map((f) => (
              <button key={f} onClick={() => tapFlavor(f)} className={`pill ${flavor === f ? "on" : ""}`}>
                {f}
                {/* One size only: show it and its price on the button itself. */}
                {products.filter((p) => p.flavor === f).length === 1 && (
                  <span className="pill-sub">
                    {products.find((p) => p.flavor === f).size} · {peso(priceOf(products.find((p) => p.flavor === f).id))}
                  </span>
                )}
              </button>
            ))}
          </div>
          {flavor && (
            <div className="size-box">
              <p className="small">{flavor}: pick a size</p>
              <div className="grid-3">
                {sizesForFlavor.map((p) => (
                  <button key={p.id} onClick={() => addCake(p)} className="pill">
                    {p.size}
                    <span className="pill-sub">{peso(priceOf(p.id))}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {items.map((i) => (
            <div key={i.product.id} className="item-row">
              <span className="grow">
                {i.product.flavor} {i.product.size}
                <span className="pill-sub">{peso(priceOf(i.product.id) * i.qty)}</span>
              </span>
              <button onClick={() => changeQty(i.product.id, -1)} className="qty-btn" aria-label="One less">
                −
              </button>
              <span className="qty">{i.qty}</span>
              <button onClick={() => changeQty(i.product.id, 1)} className="qty-btn" aria-label="One more">
                +
              </button>
            </div>
          ))}
        </Field>

        {tubsShort && (
          <p className="warn-bar">
            Resellers need at least {RESELLER_MIN_TUBS} tubs. This order has {tubCount}. You can still save it.
          </p>
        )}

        {/* Date: the next 7 days as buttons, or any date with the picker. */}
        <Field label="Pickup / delivery day">
          <div className="grid-4">
            {quickDays.map((d, i) => (
              <button key={d} onClick={() => setDueDate(d)} className={`pill small ${dueDate === d ? "on" : ""}`}>
                {i === 0 ? "Today" : i === 1 ? "Tmrw" : dayLabel(d).replace(",", "")}
              </button>
            ))}
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input small"
              aria-label="Other date"
            />
          </div>
          <Choice
            options={[
              { value: "morning", label: "Morning" },
              { value: "afternoon", label: "Afternoon" },
            ]}
            value={slot}
            onChange={setSlot}
          />
          <label className="inline-label">
            Exact time (optional)
            <input type="time" value={exactTime} onChange={(e) => setExactTime(e.target.value)} className="input auto" />
          </label>
        </Field>

        <Field label="Pickup or delivery">
          <Choice
            options={[
              { value: "pickup", label: "Pickup" },
              { value: "delivery", label: "Delivery" },
            ]}
            value={fulfillment}
            onChange={setFulfillment}
          />
          {fulfillment === "delivery" && (
            <>
              <Choice options={[...AREAS, "Other"].map((a) => ({ value: a, label: a }))} value={area} onChange={setArea} />
              {area === "Other" && (
                <input value={otherArea} onChange={(e) => setOtherArea(e.target.value)} placeholder="Which area?" className="input" />
              )}
              <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Address / landmark" className="input" />
            </>
          )}
        </Field>

        <Field label="Design">
          <input value={theme} onChange={(e) => setTheme(e.target.value)} placeholder="Theme / topper" className="input" />
          <input
            value={dedication}
            onChange={(e) => setDedication(e.target.value)}
            placeholder="Dedication, e.g. Happy 7th Birthday Mia"
            className="input"
          />
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="input" />
        </Field>

        <Field label={`Payment received · total ${peso(total)}`}>
          <div className="row">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
              placeholder="₱ amount (0 if none yet)"
              className="input"
            />
            <button onClick={() => setPaid(String(total))} className="pill">
              Full
            </button>
          </div>
          {Number(paid) > 0 && <Choice options={METHODS} value={method} onChange={setMethod} />}
        </Field>

        {/* Save bar stays at the bottom of the screen. */}
        <div className="save-bar">
          {error && <p className="error-text">{error}</p>}
          <button onClick={save} disabled={saving} className="big-btn primary">
            {saving ? "Saving..." : `Save order · ${peso(total)}`}
          </button>
        </div>
      </main>
    </Layout>
  );
}

// ---------- Small building blocks ----------

function Field({ label, children }) {
  return (
    <section className="field">
      <h2 className="field-label">{label}</h2>
      {children}
    </section>
  );
}

// A row of buttons where exactly one is picked (like radio buttons, but big).
function Choice({ options, value, onChange }) {
  return (
    <div className="row">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className={`pill grow ${value === o.value ? "on" : ""}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
