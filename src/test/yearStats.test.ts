import { describe, expect, it } from "vitest";
import { yearStats } from "@/lib/yearStats";
import type { Win } from "@/lib/types";

let n = 0;
const w = (date: string, tags: Win["tags"], extra: Partial<Win> = {}): Win =>
  ({ id: String(++n), date, title: `t${n}`, tags, size: 3, createdAt: `${date}T10:00:00Z`, kind: "win", visibility: "private", ...extra });

const wins: Win[] = [
  w("2026-01-05", ["shipped"]), w("2026-01-12", ["shipped", "led"]), w("2026-01-19", ["fixed"]),
  w("2026-03-02", ["shipped"], { visibility: "shared" }), w("2026-03-03", ["learned"], { kind: "refund", title: "Old refund" }),
  w("2026-03-04", ["led"]), w("2026-03-05", ["led"]),
  w("2026-06-10", ["learned"], { kind: "refund", title: "Broke prod", impact: "Ship behind a flag" }),
  w("2026-07-01", ["helped"], { kind: "to_try" }),
  w("2025-12-30", ["shipped"]),
];

describe("yearStats", () => {
  const s = yearStats(wins, 2026, 4);
  it("counts only this year's wins and refunds", () => expect(s.total).toBe(8));
  it("top 3 tags with counts", () => expect(s.topTags).toEqual([{ tag: "led", count: 3 }, { tag: "shipped", count: 3 }, { tag: "learned", count: 2 }].sort((a, b) => b.count - a.count || (a.tag === "shipped" ? -1 : 1))));
  it("biggest month", () => expect(s.biggestMonth).toEqual({ month: "March", count: 4 }));
  it("longest streak in weeks", () => expect(s.longestStreak).toBe(3));
  it("best refund is the most recent one, with learned line", () => expect(s.bestRefund).toEqual({ title: "Broke prod", learned: "Ship behind a flag" }));
  it("shared and stamps", () => { expect(s.shared).toBe(1); expect(s.stampsReceived).toBe(4); });
  it("calendar is Monday-aligned 7-row columns covering the year", () => {
    expect(s.calendar.every((c) => c.length === 7)).toBe(true);
    expect(s.calendar[0]![0]!.date).toBe("2025-12-29");
    expect(s.calendar.at(-1)!.some((d) => d.date === "2026-12-31")).toBe(true);
    expect(s.calendar[0]![1]!.inYear).toBe(false);
  });
  it("busiest week is the March week", () => expect(s.calendar[s.busiestWeek!]![0]!.date).toBe("2026-03-02"));
  it("empty year", () => { const e = yearStats([], 2026); expect(e.total).toBe(0); expect(e.biggestMonth).toBeNull(); expect(e.busiestWeek).toBeNull(); });
});
