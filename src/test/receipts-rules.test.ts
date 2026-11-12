import { describe, expect, it } from "vitest";
import { currentStreak, longestStreak, weekBuckets } from "@/lib/stats";
import { mergeWins, parseStore } from "@/lib/store";
import { makeSampleWins } from "@/lib/sample-data";
import type { Win } from "@/lib/types";

const w = (id: string, date: string, title = "x"): Win => ({ id, date, title, tags: ["shipped"], size: 3, createdAt: date });

describe("receipts rules", () => {
  it("current streak counts back from this week", () => {
    const now = new Date(2026, 10, 12); // Thu 12 Nov 2026
    expect(currentStreak([w("1", "2026-11-10"), w("2", "2026-11-03"), w("3", "2026-10-27"), w("4", "2026-10-13")], now)).toBe(3);
  });
  it("current streak may end with last week", () => {
    const now = new Date(2026, 10, 12);
    expect(currentStreak([w("1", "2026-11-04"), w("2", "2026-10-28")], now)).toBe(2);
  });
  it("current streak is 0 when the last two weeks are empty", () => {
    const now = new Date(2026, 10, 12);
    expect(currentStreak([w("1", "2026-10-21"), w("2", "2026-10-14")], now)).toBe(0);
  });
  it("counts consecutive weeks as a streak", () => {
    expect(longestStreak([w("1", "2026-01-05"), w("2", "2026-01-12"), w("3", "2026-01-19"), w("4", "2026-02-16")])).toBe(3);
  });
  it("builds 13 weekly buckets ending this week", () => {
    const b = weekBuckets([w("1", "2026-11-11"), w("2", "2026-11-10")], new Date(2026, 10, 11));
    expect(b).toHaveLength(13);
    expect(b[12]?.count).toBe(2);
  });
  it("rejects stores with wrong version or titles over 80 chars", () => {
    expect(parseStore({ version: 2, wins: [] })).toBeNull();
    expect(parseStore({ version: 1, wins: [w("1", "2026-01-01", "a".repeat(81))] })).toBeNull();
  });
  it("merge replaces by id instead of duplicating", () => {
    expect(mergeWins([w("1", "2026-01-01")], [w("1", "2026-01-02"), w("2", "2026-01-03")])).toHaveLength(2);
  });
  it("sample data has 20 valid wins", () => {
    expect(parseStore({ version: 1, wins: makeSampleWins() })?.wins).toHaveLength(20);
  });
});
