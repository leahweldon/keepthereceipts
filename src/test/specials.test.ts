import { describe, expect, it } from "vitest";
import { SPECIALS, specialFor } from "@/lib/specials";
describe("today's special", () => {
  it("has 12 prompts", () => expect(SPECIALS).toHaveLength(12));
  it("is the same all ISO week (Mon–Sun)", () => {
    expect(specialFor(new Date(2026, 10, 9))).toBe(specialFor(new Date(2026, 10, 15)));
  });
  it("changes on the next Monday", () => {
    expect(specialFor(new Date(2026, 10, 15))).not.toBe(specialFor(new Date(2026, 10, 16)));
  });
});
