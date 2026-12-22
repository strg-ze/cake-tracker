// Fixed lists used around the app. They match the values the database
// accepts (see supabase/migrations/0001_initial_schema.sql).

// The normal path an order moves along. "cancelled" is kept separate
// because it isn't a step: any order can be cancelled and restored.
export const STATUSES = ["confirmed", "baking", "ready", "completed"];

export const STATUS_LABEL = {
  confirmed: "Confirmed",
  baking: "Baking",
  ready: "Ready",
  completed: "Done",
  cancelled: "Cancelled",
};

// The text on the big button that moves an order to the next status.
export const NEXT_ACTION = {
  confirmed: "Start baking",
  baking: "Mark ready",
  ready: "Picked up / delivered",
  completed: null,
};

export const AREAS = ["Sagay Proper", "Bato"];

export const CUSTOMER_TYPES = [
  { value: "regular", label: "Regular" },
  { value: "returning", label: "Returning" },
  { value: "reseller", label: "Reseller" },
];

export const METHODS = [
  { value: "cash", label: "Cash" },
  { value: "gcash", label: "GCash" },
  { value: "bank", label: "Bank" },
];

// The button for taking a cake off stock without a sale (spoiled, family,
// given away). Change the words here and they change everywhere.
export const WRITTEN_OFF_LABEL = "Written off";

// Stock change reasons, as shown on screen.
export const REASON_LABEL = {
  baked: "Baked",
  sold: "Sold",
  spoiled: "Spoiled",
  written_off: WRITTEN_OFF_LABEL,
  adjusted: "Count fixed",
  swapped: "Swapped",
};

// Resellers must order at least this many tubs (assorted flavors).
export const RESELLER_MIN_TUBS = 10;
// Which products count as a tub: size "Tub", plus Brazos 750 ml and
// Revel Bar 10 pcs, which are on the tub price list too.
export function isTub(product) {
  return product.size === "Tub" || product.size === "750 ml" || product.size === "Kraft (10 pcs)";
}

// Tubs are sold in-store on the Sell screen, and can also be pre-ordered
// (e.g. a reseller ordering 10 for Friday). Set to false to hide tubs
// from the Pre-order screen.
export const TUBS_IN_PREORDERS = true;

// Usernames: Supabase logins need an email, so a username like "andrea" is
// turned into "andrea@staff.andreascakes.app" behind the scenes. No emails
// are ever sent there. When creating a user in Supabase, use this same
// ending. Typing something with "@" logs in with that email as-is.
export const USERNAME_DOMAIN = "staff.andreascakes.app";

export function loginEmail(typed) {
  const u = typed.trim().toLowerCase();
  return u.includes("@") ? u : `${u}@${USERNAME_DOMAIN}`;
}

// Only the owner sees the Summary page. Set to false to show it to helpers too.
export const SUMMARY_OWNER_ONLY = true;
