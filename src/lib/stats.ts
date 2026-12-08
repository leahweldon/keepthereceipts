import type { Tag, Win } from "./types";
import { TAGS } from "./types";

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseISO = (s: string) => {
  const [y = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
export const today = () => toISO(new Date());

/** Monday of the week containing d. */
export function weekStart(d: Date) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

export function quarterStart(d: Date) {
  return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
}

/** Win counts for the last `n` weeks, oldest first, ending with the current week. */
export function weekBuckets(wins: Win[], now: Date, n = 13) {
  const start = weekStart(now);
  const buckets = Array.from({ length: n }, (_, i) => {
    const s = new Date(start);
    s.setDate(s.getDate() - (n - 1 - i) * 7);
    return { start: s, count: 0 };
  });
  const first = buckets[0]!.start.getTime();
  wins.forEach((w) => {
    const t = weekStart(parseISO(w.date)).getTime();
    if (t < first) return;
    const idx = Math.round((t - first) / (7 * 864e5));
    const bucket = buckets[idx];
    if (bucket) bucket.count++;
  });
  return buckets;
}

/** Longest run of consecutive calendar weeks containing at least one win. */
export function longestStreak(wins: Win[]) {
  const weeks = [...new Set(wins.map((w) => weekStart(parseISO(w.date)).getTime()))].sort((a, b) => a - b);
  let best = 0, run = 0, prev = 0;
  weeks.forEach((t) => {
    run = prev && Math.round((t - prev) / (7 * 864e5)) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  });
  return best;
}

/** Consecutive ISO weeks with ≥1 item, ending with the current or previous week. */
export function currentStreak(wins: Win[], now: Date = new Date()) {
  const weeks = new Set(wins.map((w) => toISO(weekStart(parseISO(w.date)))));
  const cursor = weekStart(now);
  // Step through local calendar Mondays, not elapsed milliseconds (DST-safe).
  if (!weeks.has(toISO(cursor))) cursor.setDate(cursor.getDate() - 7);
  let n = 0;
  while (weeks.has(toISO(cursor))) {
    n++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return n;
}

export function tagCounts(wins: Win[]) {
  const c = Object.fromEntries(TAGS.map((t) => [t, 0])) as Record<Tag, number>;
  wins.forEach((w) => w.tags.forEach((t) => c[t]++));
  return c;
}

export function biggestTag(wins: Win[]): Tag | null {
  const c = tagCounts(wins);
  let best: Tag | null = null;
  TAGS.forEach((t) => {
    if (c[t] > 0 && (!best || c[t] > c[best])) best = t;
  });
  return best;
}

export function inRange(wins: Win[], from: string, to: string) {
  return wins.filter((w) => w.date >= from && w.date <= to);
}

export type RangeKey = "quarter" | "6months" | "year" | "custom";
export function rangeFor(key: Exclude<RangeKey, "custom">, now: Date) {
  const to = toISO(now);
  if (key === "quarter") return { from: toISO(quarterStart(now)), to };
  if (key === "year") return { from: `${now.getFullYear()}-01-01`, to };
  const f = new Date(now);
  f.setMonth(f.getMonth() - 6);
  return { from: toISO(f), to };
}

export function sortWins(wins: Win[]) {
  return [...wins].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
}

export function groupByMonth(wins: Win[]) {
  const groups: { key: string; label: string; wins: Win[] }[] = [];
  sortWins(wins).forEach((w) => {
    const key = w.date.slice(0, 7);
    let g = groups[groups.length - 1];
    if (!g || g.key !== key) {
      const label = parseISO(w.date).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
      g = { key, label, wins: [] };
      groups.push(g);
    }
    g.wins.push(w);
  });
  return groups;
}

export const fmtShort = (iso: string) =>
  parseISO(iso).toLocaleDateString("en-GB", { day: "2-digit", month: "short" }).toUpperCase();
export const fmtLong = (iso: string) =>
  parseISO(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
