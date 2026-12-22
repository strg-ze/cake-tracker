// Products and prices (owner only). The list is read-only until you tap
// Edit on an item; then you can change its 3 prices, rename it, or hide it
// from the Pre-order and Sell screens.
// Hiding is used instead of deleting, so old orders keep showing their cake.
// The database also blocks helpers from changing anything here.
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { useProfile } from "../lib/profile.js";
import { CUSTOMER_TYPES, isTub } from "../lib/constants.js";
import { peso } from "../lib/dates.js";
import Layout from "../components/Layout.jsx";

export default function ProductsPage() {
  const profile = useProfile();
  const [products, setProducts] = useState([]); // { id, flavor, size, active, sort_order }
  const [prices, setPrices] = useState([]); // { product_id, customer_type, price }
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const [reload, setReload] = useState(0);
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null); // the product being edited
  const [tab, setTab] = useState("tubs"); // "tubs" or "cakes", like the Stock page

  useEffect(() => {
    supabase
      .from("products")
      .select("id, flavor, size, category, active, sort_order")
      .order("sort_order")
      .then(({ data, error }) => (error ? setError(error.message) : setProducts(data ?? [])));
    supabase
      .from("prices")
      .select("product_id, customer_type, price")
      .then(({ data }) => setPrices(data ?? []));
  }, [reload]);

  if (profile && profile.role !== "owner") {
    return (
      <Layout>
        <p className="muted">Only the owner can change products and prices.</p>
      </Layout>
    );
  }

  const priceOf = (id, type) => prices.find((p) => p.product_id === id && p.customer_type === type)?.price ?? "";

  // Group the products by flavor, keeping the button order.
  const flavors = [...new Set(products.map((p) => p.flavor))];

  // Search: show products whose flavor or size contains every typed word,
  // so "ube 8" finds Ube de Leche 8" and Ube Cheese 8".
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const inTab = (p) => (tab === "tubs" ? isTub(p) : !isTub(p));
  const matchesSearch = (p) => inTab(p) && words.every((w) => `${p.flavor} ${p.size}`.toLowerCase().includes(w));
  const shownFlavors = flavors.filter((f) => products.some((p) => p.flavor === f && matchesSearch(p)));

  // Runs a save, then shows a message and reloads the list.
  async function run(steps, doneText) {
    setError(null);
    setMessage(null);
    for (const step of steps) {
      const { error } = await step();
      if (error) return setError(error.message);
    }
    setMessage(doneText);
    setEditingId(null);
    setReload((n) => n + 1);
  }

  function savePrices(product, values) {
    const rows = CUSTOMER_TYPES.map((t) => ({
      product_id: product.id,
      customer_type: t.value,
      price: Number(values[t.value]) || 0,
    }));
    return run(
      [() => supabase.from("prices").upsert(rows, { onConflict: "product_id,customer_type" })],
      `Saved ${product.flavor} ${product.size}.`,
    );
  }

  function toggle(product) {
    return run(
      [() => supabase.from("products").update({ active: !product.active }).eq("id", product.id)],
      `${product.flavor} ${product.size} is now ${product.active ? "hidden" : "showing"}.`,
    );
  }

  function renameSize(product) {
    const size = window.prompt(`New size name for ${product.flavor} ${product.size}:`, product.size);
    if (!size || size.trim() === product.size) return;
    return run(
      [() => supabase.from("products").update({ size: size.trim() }).eq("id", product.id)],
      "Renamed.",
    );
  }

  function renameFlavor(flavor) {
    const name = window.prompt(`New name for ${flavor}:`, flavor);
    if (!name || name.trim() === flavor) return;
    return run(
      [() => supabase.from("products").update({ flavor: name.trim() }).eq("flavor", flavor)],
      "Renamed.",
    );
  }

  async function addProduct({ flavor, size, values }) {
    const category = tab === "tubs" ? "tub" : "cake";
    // New sizes go after the flavor's other sizes; new flavors go last.
    const same = products.filter((p) => p.flavor === flavor);
    const maxAll = Math.max(0, ...products.map((p) => p.sort_order));
    const sort_order = same.length ? Math.max(...same.map((p) => p.sort_order)) + 1 : Math.ceil((maxAll + 1) / 10) * 10;

    setError(null);
    const { data, error } = await supabase
      .from("products")
      .insert({ flavor, size, sort_order, category })
      .select("id, flavor, size")
      .single();
    if (error) {
      setError(error.code === "23505" ? `${flavor} ${size} already exists.` : error.message);
      return false;
    }
    await savePrices(data, values);
    setMessage(`Added ${flavor} ${size}.`);
    return true;
  }

  return (
    <Layout>
      <main className="form">
        <header className="page-header">
          <h1>Products</h1>
        </header>

        {error && <p className="error-bar" onClick={() => setError(null)}>{error} (tap to hide)</p>}
        {message && <p className="ok-bar" onClick={() => setMessage(null)}>{message}</p>}

        <div className="tabs">
          <button className={`tab ${tab === "tubs" ? "on" : ""}`} onClick={() => setTab("tubs")}>
            Tubs ({products.filter(isTub).length})
          </button>
          <button className={`tab ${tab === "cakes" ? "on" : ""}`} onClick={() => setTab("cakes")}>
            Big cakes ({products.filter((p) => !isTub(p)).length})
          </button>
        </div>

        {/* key={tab} resets the form when switching tabs. */}
        <AddProduct
          key={tab}
          isTubTab={tab === "tubs"}
          flavors={[...new Set(products.filter(inTab).map((p) => p.flavor))]}
          onAdd={addProduct}
        />

        <input
          type="search"
          className="input"
          placeholder="Search products, e.g. ube 8"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {words.length > 0 && shownFlavors.length === 0 && <p className="muted">No products match “{search}”.</p>}

        {shownFlavors.map((flavor) => (
          <section key={flavor} className="product-group">
            <div className="row center">
              <h2 className="grow">{flavor}</h2>
              {/* Renaming the whole flavor only shows while editing one of its items. */}
              {products.some((p) => p.flavor === flavor && p.id === editingId) && (
                <button className="link-btn" onClick={() => renameFlavor(flavor)}>
                  Rename flavor
                </button>
              )}
            </div>
            {products
              .filter((p) => p.flavor === flavor && matchesSearch(p))
              .map((p) => (
                <ProductRow
                  key={`${p.id}-${reload}`}
                  product={p}
                  initial={Object.fromEntries(CUSTOMER_TYPES.map((t) => [t.value, String(priceOf(p.id, t.value))]))}
                  onSave={savePrices}
                  onToggle={toggle}
                  onRename={renameSize}
                  editing={editingId === p.id}
                  onEdit={() => setEditingId(p.id)}
                  onCancel={() => setEditingId(null)}
                />
              ))}
          </section>
        ))}
      </main>
    </Layout>
  );
}

// One size of one flavor: its 3 prices, Save (shows once something changed),
// and Hide/Show.
// One size of one flavor. Normally just shows its prices with an Edit
// button. While editing: price boxes, Rename, Hide/Show, Save and Cancel.
function ProductRow({ product, initial, onSave, onToggle, onRename, editing, onEdit, onCancel }) {
  const [values, setValues] = useState(initial);
  const changed = CUSTOMER_TYPES.some((t) => values[t.value] !== initial[t.value]);

  if (!editing) {
    return (
      <div className={`product-row ${product.active ? "" : "hidden-product"}`}>
        <div className="row center">
          <span className="size-name grow">{product.size}</span>
          {!product.active && <span className="badge cancelled">Hidden</span>}
          <button className="ghost-btn small" onClick={onEdit}>
            Edit
          </button>
        </div>
        <div className="price-view">
          {CUSTOMER_TYPES.map((t) => (
            <span key={t.value}>
              <span className="muted small">{t.label}</span>
              <b>{initial[t.value] === "" ? "–" : peso(Number(initial[t.value]))}</b>
            </span>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="product-row editing">
      <div className="row center">
        <span className="size-name grow">{product.size}</span>
        <button className="link-btn" onClick={() => onRename(product)}>
          Rename
        </button>
        <button className="ghost-btn small" onClick={() => onToggle(product)}>
          {product.active ? "Hide" : "Show"}
        </button>
      </div>
      <PriceInputs values={values} onChange={setValues} />
      <div className="row">
        <button
          className="big-btn outline"
          onClick={() => {
            setValues(initial);
            onCancel();
          }}
        >
          Cancel
        </button>
        <button className="big-btn primary" disabled={!changed} onClick={() => onSave(product, values)}>
          Save
        </button>
      </div>
    </div>
  );
}

function PriceInputs({ values, onChange }) {
  return (
    <div className="grid-3">
      {CUSTOMER_TYPES.map((t) => (
        <label key={t.value} className="price-input">
          <span className="small muted">{t.label}</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            className="input"
            value={values[t.value]}
            onChange={(e) => onChange({ ...values, [t.value]: e.target.value })}
          />
        </label>
      ))}
    </div>
  );
}

// Adds to the tab you're on: a tub on the Tubs tab, a big cake on Big cakes.
function AddProduct({ isTubTab, flavors, onAdd }) {
  const empty = { regular: "", returning: "", reseller: "" };
  const [open, setOpen] = useState(false);
  const [flavor, setFlavor] = useState("");
  const [size, setSize] = useState(isTubTab ? "Tub" : "");
  const [values, setValues] = useState(empty);

  if (!open) {
    return (
      <button className="big-btn primary" onClick={() => setOpen(true)}>
        + Add a {isTubTab ? "tub" : "big cake"}
      </button>
    );
  }

  async function submit(e) {
    e.preventDefault();
    // Returning / reseller left blank = same as regular.
    const filled = {
      regular: values.regular,
      returning: values.returning || values.regular,
      reseller: values.reseller || values.regular,
    };
    const ok = await onAdd({ flavor: flavor.trim(), size: size.trim(), values: filled });
    if (ok) {
      setSize(isTubTab ? "Tub" : "");
      setValues(empty);
    }
  }

  return (
    <form className="product-group" onSubmit={submit}>
      <h2>Add a {isTubTab ? "tub" : "big cake"}</h2>
      <input
        list="flavor-names"
        required
        className="input"
        placeholder={isTubTab ? "Name, e.g. Yema Cake" : "Flavor, e.g. Mango (pick one to add a new size)"}
        value={flavor}
        onChange={(e) => setFlavor(e.target.value)}
      />
      <datalist id="flavor-names">
        {flavors.map((f) => (
          <option key={f} value={f} />
        ))}
      </datalist>
      <input
        required
        className="input"
        placeholder={'Size, e.g. 8" or Tray (70 pcs)'}
        value={size}
        onChange={(e) => setSize(e.target.value)}
      />
      <PriceInputs values={values} onChange={setValues} />
      <p className="small muted">Leave Returning or Reseller empty to use the Regular price.</p>
      <div className="row">
        <button type="button" className="big-btn outline" onClick={() => setOpen(false)}>
          Close
        </button>
        <button type="submit" className="big-btn primary" disabled={!values.regular}>
          Add
        </button>
      </div>
    </form>
  );
}
