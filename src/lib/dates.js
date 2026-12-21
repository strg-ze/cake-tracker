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
