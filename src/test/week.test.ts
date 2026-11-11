import { describe, expect, it } from "vitest";
import { isoWeek, shiftWeek, weekBucket } from "@/lib/week";
import { TITLE_MAX, tryTitle } from "@/lib/types";

describe("weekBucket", () => {
  const now = new Date(2026, 10, 11, 12); // Wed 11 Nov 2026
  it("puts Sunday 23:59 in the week that started the Monday before", () => {
    expect(weekBucket(new Date(2026, 10, 15, 23, 59), now).from).toBe("2026-11-09");
  });
  it("starts a new week at Monday 00:00", () => {
    expect(weekBucket(new Date(2026, 10, 16, 0, 0), now).from).toBe("2026-11-16");
  });
  it("runs Monday to Sunday", () => {
    const b = weekBucket("2026-11-11", now);
    expect([b.from, b.to]).toEqual(["2026-11-09", "2026-11-15"]);
  });
  it("marks the current week open and earlier weeks closed", () => {
    expect(weekBucket("2026-11-11", now)).toMatchObject({ current: true, closed: false });
    expect(weekBucket("2026-11-08", now)).toMatchObject({ current: false, closed: true });
  });
  it("uses ISO week numbers", () => {
    expect(weekBucket("2026-11-11", now).week).toBe(46);
    expect(isoWeek(new Date(2026, 0, 1))).toEqual({ week: 1, year: 2026 });
  });
  it("handles the year boundary (Wed 31 Dec 2025 is in week 1 of 2026, Mon 29 Dec)", () => {
    const b = weekBucket("2025-12-31", now);
    expect(b).toMatchObject({ from: "2025-12-29", to: "2026-01-04", week: 1, year: 2026 });
  });
  it("shifts by whole weeks", () => {
    expect(shiftWeek("2026-11-09", -1)).toBe("2026-11-02");
  });
});

describe("steal this", () => {
  it("prefixes TRY: and stays within the title limit", () => {
    expect(tryTitle("Ship it")).toBe("TRY: Ship it");
    expect(tryTitle("a".repeat(80))).toHaveLength(TITLE_MAX);
  });
});
