import { TAGS, isWinItem, type Tag, type Win } from "./types";
import { parseISO, toISO, weekStart } from "./stats";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEK = 7 * 864e5;

export type CalDay = { date: string; count: number; inYear: boolean };
export type YearStats = {
  year: number;
  total: number;
  topTags: { tag: Tag; count: number }[];
  biggestMonth: { month: string; count: number } | null;
  longestStreak: number; // consecutive Monday–Sunday weeks with ≥1 item
  bestRefund: { title: string; learned?: string } | null;
  shared: number;
  stampsReceived: number;
  /** Columns of 7 days (Mon→Sun), Monday-aligned, covering the whole year. */
  calendar: CalDay[][];
  busiestWeek: number | null; // column index
};

/** Pure: everything /year shows. `stampsReceived` comes from the caller (it lives on other rows). */
export function yearStats(all: Win[], year: number, stampsReceived = 0): YearStats {
  const wins = all.filter((w) => isWinItem(w) && w.date.startsWith(`${year}-`));
  const tagCount = new Map<Tag, number>();
  wins.forEach((w) => w.tags.forEach((t) => tagCount.set(t, (tagCount.get(t) ?? 0) + 1)));
  const topTags = [...tagCount].map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || TAGS.indexOf(a.tag) - TAGS.indexOf(b.tag)).slice(0, 3);

  const months = Array<number>(12).fill(0);
  wins.forEach((w) => months[Number(w.date.slice(5, 7)) - 1]!++);
  const bm = months.reduce((b, c, i) => (c > months[b]! ? i : b), 0);
  const biggestMonth = months[bm]! > 0 ? { month: MONTHS[bm]!, count: months[bm]! } : null;

  const weeks = [...new Set(wins.map((w) => weekStart(parseISO(w.date)).getTime()))].sort((a, b) => a - b);
  let longest = 0, run = 0, prev = 0;
  for (const t of weeks) { run = prev && Math.round((t - prev) / WEEK) === 1 ? run + 1 : 1; longest = Math.max(longest, run); prev = t; }

  const refund = wins.filter((w) => w.kind === "refund").sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt))[0];
  const bestRefund = refund ? { title: refund.title, ...(refund.impact ? { learned: refund.impact } : {}) } : null;

  const perDay = new Map<string, number>();
  wins.forEach((w) => perDay.set(w.date, (perDay.get(w.date) ?? 0) + 1));
  const start = weekStart(new Date(year, 0, 1));
  const end = new Date(year, 11, 31);
  const calendar: CalDay[][] = [];
  for (let c = new Date(start); c <= end; ) {
    const col: CalDay[] = [];
    for (let r = 0; r < 7; r++) {
      const iso = toISO(c);
      col.push({ date: iso, count: perDay.get(iso) ?? 0, inYear: c.getFullYear() === year });
      c.setDate(c.getDate() + 1);
    }
    calendar.push(col);
  }
  let busiestWeek: number | null = null, bw = 0;
  calendar.forEach((col, i) => { const n = col.reduce((s, d) => s + (d.inYear ? d.count : 0), 0); if (n > bw) { bw = n; busiestWeek = i; } });

  return {
    year, total: wins.length, topTags, biggestMonth, longestStreak: longest, bestRefund,
    shared: wins.filter((w) => w.visibility === "shared").length, stampsReceived, calendar, busiestWeek,
  };
}
