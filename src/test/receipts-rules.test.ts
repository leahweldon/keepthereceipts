import { describe, expect, it } from "vitest";
import { longestStreak, weekBuckets } from "@/lib/stats";
import { mergeWins, parseStore } from "@/lib/store";
import { makeSampleWins } from "@/lib/sample-data";
import type { Win } from "@/lib/types";

const w = (id: string, date: string, title = "x"): Win => ({ id, date, title, tags: ["shipped"], size: 3, createdAt: date });

describe("receipts rules", () => {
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
