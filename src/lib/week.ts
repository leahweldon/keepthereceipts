import { parseISO, toISO, weekStart } from "./stats";

/** ISO-8601 week number for the week containing d (weeks start Monday). */
export function isoWeek(d: Date) {
  const t = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  t.setDate(t.getDate() + 3 - ((t.getDay() + 6) % 7)); // Thursday of this week
  const jan4 = new Date(t.getFullYear(), 0, 4);
  return { week: 1 + Math.round(((t.getTime() - jan4.getTime()) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7), year: t.getFullYear() };
}

export type WeekBucket = { from: string; to: string; week: number; year: number; current: boolean; closed: boolean };

/** The Mon–Sun week (viewer's local time) containing `date`, relative to `now`. */
export function weekBucket(date: string | Date, now: Date): WeekBucket {
  const d = typeof date === "string" ? parseISO(date) : date;
  const start = weekStart(d);
  const end = new Date(start);
  end.setDate(end.getDate() + 6);
  const cur = weekStart(now).getTime();
  const { week, year } = isoWeek(start);
  return { from: toISO(start), to: toISO(end), week, year, current: start.getTime() === cur, closed: start.getTime() < cur };
}

export function shiftWeek(from: string, n: number) {
  const d = parseISO(from);
  d.setDate(d.getDate() + n * 7);
  return toISO(d);
}
