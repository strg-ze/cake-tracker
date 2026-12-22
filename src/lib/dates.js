// Date helpers. Dates are kept as plain "YYYY-MM-DD" strings (the same format
// the database uses for due_date), always in Philippine time, so a phone set
// to the wrong time zone still shows the right day.

const TZ = "Asia/Manila";

/** Today's date in the Philippines, e.g. "2026-12-24". */
export function todayPH() {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

/** Add (or subtract) whole days: addDays("2026-12-31", 1) -> "2027-01-01". */
export function addDays(day, n) {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** "2026-12-24" -> "Thu, Dec 24" */
export function dayLabel(day) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

/** "14:30:00" -> "2:30 PM" */
export function timeLabel(time) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  const hour12 = ((h + 11) % 12) + 1;
  return `${hour12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

/** 1500 -> "₱1,500" */
export function peso(n) {
  return `₱${n.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
}

/** First day of the month and first day of the next month:
 *  monthRange("2026-12-21") -> ["2026-12-01", "2027-01-01"] */
export function monthRange(day) {
  const first = `${day.slice(0, 7)}-01`;
  const next = new Date(`${first}T00:00:00Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  return [first, next.toISOString().slice(0, 10)];
}

/** "2026-12-21" -> "December" */
export function monthName(day) {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long" });
}

/** Start (inclusive) and end (exclusive) of the day / week / month that
 *  contains `day`. Weeks run Monday to Sunday.
 *  periodRange("week", "2026-12-24") -> ["2026-12-21", "2026-12-28"] */
export function periodRange(kind, day) {
  if (kind === "day") return [day, addDays(day, 1)];
  if (kind === "week") {
    const weekday = new Date(`${day}T00:00:00Z`).getUTCDay(); // 0 = Sunday
    const monday = addDays(day, -((weekday + 6) % 7));
    return [monday, addDays(monday, 7)];
  }
  return monthRange(day);
}

/** Move to the previous (-1) or next (+1) day / week / month. */
export function shiftPeriod(kind, day, n) {
  if (kind === "day") return addDays(day, n);
  if (kind === "week") return addDays(day, 7 * n);
  const d = new Date(`${day.slice(0, 7)}-01T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return d.toISOString().slice(0, 10);
}

/** "Tue, Dec 22" / "Dec 21 – Dec 27" / "December 2026" */
export function periodLabel(kind, day) {
  const [from, to] = periodRange(kind, day);
  if (kind === "day") return dayLabel(from);
  if (kind === "week") {
    const short = (d) =>
      new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" });
    return `${short(from)} – ${short(addDays(to, -1))}`;
  }
  return new Date(`${from}T00:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", month: "long", year: "numeric" });
}
