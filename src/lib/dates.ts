// Expiry-date helpers. Dates are stored as ISO (yyyy-mm-dd) and shown as dd-mm-yyyy.
const MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
};

const pad = (n: number) => String(n).padStart(2, "0");

function valid(y: number, m: number, d: number): string | null {
  if (y < 100) y += 2000;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

function lastDay(y: number, m: number) {
  if (y < 100) y += 2000;
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function todayISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Turn almost any printed expiry date into yyyy-mm-dd, or null. Day-first is assumed for numeric dates. */
export function normalizeDate(input: string, now = new Date()): string | null {
  const s = input.toLowerCase().replace(/(best before|use by|exp(iry|ires)?\.?|bb|consume before|:)/g, " ").trim();
  if (!s) return null;
  const rel = s.match(/^in\s+(\d+)\s+(day|week|month)s?$/);
  if (s === "today" || s === "tomorrow" || rel) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (s === "tomorrow") d.setDate(d.getDate() + 1);
    if (rel) {
      const n = Number(rel[1]);
      if (rel[2] === "day") d.setDate(d.getDate() + n);
      else if (rel[2] === "week") d.setDate(d.getDate() + 7 * n);
      else d.setMonth(d.getMonth() + n);
    }
    return todayISO(d);
  }
  let m = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return valid(Number(m[1]), Number(m[2]), Number(m[3]));
  m = s.match(/(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{2,4})/);
  if (m) return valid(Number(m[3]), Number(m[2]), Number(m[1]));
  m = s.match(/(\d{1,2})(?:st|nd|rd|th)?[\s\-/.]*([a-z]{3,9})[\s\-/.,]*(\d{2,4})?/);
  if (m && MONTHS[m[2]!.slice(0, m[2] === "sept" ? 4 : 3)]) {
    const mon = MONTHS[m[2]!.slice(0, 3)]!;
    let y = m[3] ? Number(m[3]) : now.getFullYear();
    let r = valid(y, mon, Number(m[1]));
    if (r && !m[3] && r < todayISO(now)) r = valid(++y, mon, Number(m[1]));
    return r;
  }
  m = s.match(/([a-z]{3,9})[\s\-/.]*(\d{1,2})(?:st|nd|rd|th)?[,\s]+(\d{4})/);
  if (m && MONTHS[m[1]!.slice(0, 3)]) return valid(Number(m[3]), MONTHS[m[1]!.slice(0, 3)]!, Number(m[2]));
  m = s.match(/([a-z]{3,9})[\s\-/.]*(\d{2,4})/);
  if (m && MONTHS[m[1]!.slice(0, 3)]) {
    const y = Number(m[2]); const mon = MONTHS[m[1]!.slice(0, 3)]!;
    return valid(y, mon, lastDay(y, mon));
  }
  m = s.match(/^(\d{1,2})[-/.](\d{4}|\d{2})$/);
  if (m) { const y = Number(m[2]); const mon = Number(m[1]); return mon >= 1 && mon <= 12 ? valid(y, mon, lastDay(y, mon)) : null; }
  return null;
}

/** yyyy-mm-dd -> dd-mm-yyyy */
export function toDMY(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}-${m}-${y}`;
}

export function daysLeft(iso: string, now = new Date()) {
  const [y, m, d] = iso.split("-").map(Number);
  const a = Date.UTC(y!, m! - 1, d!);
  const b = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((a - b) / 86400000);
}

export type Urgency = "expired" | "today" | "critical" | "reminder" | "fresh";
/** Reminder window: 5 to 3 days before expiry ("use this first"); 2 days or less is critical. */
export function urgency(days: number): Urgency {
  if (days < 0) return "expired";
  if (days === 0) return "today";
  if (days <= 2) return "critical";
  if (days <= 5) return "reminder";
  return "fresh";
}

export function toKg(quantity: number | null | undefined, unit: string) {
  const q = quantity ?? 1;
  switch (unit) {
    case "kg": case "l": return q;
    case "g": case "ml": return q / 1000;
    case "dozen": return q * 0.6;
    default: return q * 0.25;
  }
}

export function lastMonths(n: number) {
  const out: { key: string; label: string }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleString("en-US", { month: "short" }) });
  }
  return out;
}

