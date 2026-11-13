import { describe, expect, it } from "vitest";
import { swBlocked } from "@/lib/pwa";
import { detectPlatform } from "@/components/InstallHint";

describe("service worker guard", () => {
  it("never registers in Lovable preview or dev", () => {
    expect(swBlocked("id-preview--8a68ffdb.lovable.app", "", false, true)).toBe(true);
    expect(swBlocked("myapp.lovable.app", "", false, false)).toBe(true);
    expect(swBlocked("myapp.lovable.app", "", true, true)).toBe(true);
    expect(swBlocked("myapp.lovable.app", "?sw=off", false, true)).toBe(true);
  });
  it("registers on the published site", () => {
    expect(swBlocked("receipts.lovable.app", "", false, true)).toBe(false);
  });
  it("detects platform for the hint", () => {
    expect(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)")).toBe("ios");
    expect(detectPlatform("Mozilla/5.0 (Linux; Android 15)")).toBe("android");
    expect(detectPlatform("Mozilla/5.0 (Macintosh)")).toBe(null);
  });
});
