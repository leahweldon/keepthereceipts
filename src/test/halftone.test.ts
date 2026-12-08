import { describe, expect, it } from "vitest";
import { activityColumns, receiptDots } from "@/lib/halftone";
import type { Win } from "@/lib/types";

const win = (date: string, kind: Win["kind"] = "win"): Win => ({ id: date, date, title: "Test", tags: ["shipped"], size: 3, createdAt: date, kind });

describe("halftone activity", () => {
  const now = new Date(2026, 11, 8, 12);
  it("counts 13 Monday-starting weeks, oldest first, across Sunday/Monday", () => {
    const columns = activityColumns([win("2026-09-14"), win("2026-09-13"), win("2026-12-06"), win("2026-12-07"), win("2026-12-14")], now);
    expect(columns).toHaveLength(13);
    expect(columns[0]).toMatchObject({ from: "2026-09-14", count: 1 });
    expect(columns[11]).toMatchObject({ from: "2026-11-30", count: 1 });
    expect(columns[12]).toMatchObject({ from: "2026-12-07", count: 1 });
  });
  it("caps dots at four without losing the actual count", () => {
    expect(activityColumns(Array.from({ length: 6 }, () => win("2026-12-08")), now)[12]).toMatchObject({ count: 6, filled: 4 });
  });
  it("includes refunds but not to-try items", () => {
    expect(activityColumns([win("2026-12-08", "refund"), win("2026-12-08", "to_try")], now)[12]?.count).toBe(1);
  });
  it("highlights only the final two weeks", () => {
    expect(activityColumns([], now).map((week) => week.coral)).toEqual([...Array<boolean>(11).fill(false), true, true]);
  });
});

describe("receipt sampling", () => {
  it("leaves four text-line gaps and samples on a six-pixel grid", () => {
    const dots = receiptDots(240, 240);
    expect(dots.some((dot) => !dot.halo)).toBe(true);
    expect(dots.every((dot) => (dot.x - 3) % 6 === 0 && (dot.y - 3) % 6 === 0)).toBe(true);
    for (const line of [42, 72, 102, 132]) {
      expect(dots.some((dot) => !dot.halo && dot.x > 73 && dot.x < 167 && Math.abs(dot.y - 24 - line) < 5)).toBe(false);
    }
    expect(dots.some((dot) => dot.halo && dot.alpha > 0 && dot.alpha <= .55 && dot.radius < 2.3)).toBe(true);
  });
});