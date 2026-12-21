// Box labels: what gets written on the cake box, e.g. "M. Santos".
// Always first initial + last name. If two orders on the same day would get
// the same label, the later ones get a number: "M. Santos 2".
// (The database still gives each order a number like "24-07"; it's just not
// shown anymore.)

const SUFFIXES = new Set(["jr", "jr.", "sr", "sr.", "ii", "iii", "iv"]);
// Words that belong to a Filipino/Spanish last name: "Dela Cruz", "De los Santos".
const PARTICLES = new Set(["de", "dela", "del", "delos", "los", "la", "san", "sta", "sta.", "santa", "van", "von"]);

/** "Maria Clara Dela Cruz Jr." -> "M. Dela Cruz",  "Jun" -> "Jun" */
export function baseLabel(fullName) {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  while (words.length > 1 && SUFFIXES.has(words.at(-1).toLowerCase())) words.pop();
  if (words.length === 0) return "No name";
  if (words.length === 1) return words[0];

  // Last name = last word, plus any particles just before it.
  let start = words.length - 1;
  while (start > 1 && PARTICLES.has(words[start - 1].toLowerCase())) start--;
  return `${words[0][0].toUpperCase()}. ${words.slice(start).join(" ")}`;
}

/** Labels for a list of orders (each with id, due_date and customers.name).
 *  Returns a Map of order id -> label. Clashes are numbered per day in the
 *  order the orders were entered, so a label never changes once written. */
export function boxLabels(orders) {
  const labels = new Map();
  const seen = new Map(); // "2026-12-24|M. Santos" -> how many so far
  for (const o of [...orders].sort((a, b) => a.id - b.id)) {
    const base = baseLabel(o.customers?.name);
    const key = `${o.due_date}|${base.toLowerCase()}`;
    const n = (seen.get(key) ?? 0) + 1;
    seen.set(key, n);
    labels.set(o.id, n === 1 ? base : `${base} ${n}`);
  }
  return labels;
}
