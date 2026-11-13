import { describe, expect, it, beforeEach } from "vitest";
import { printerSoundOn, setPrinterSound } from "@/lib/printer";
describe("printer sound setting", () => {
  beforeEach(() => localStorage.clear());
  it("defaults to on", () => expect(printerSoundOn()).toBe(true));
  it("remembers off", () => { setPrinterSound(false); expect(printerSoundOn()).toBe(false); });
});
