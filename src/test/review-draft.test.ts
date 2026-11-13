import { describe, expect, it } from "vitest";
import { AI_DAILY_LIMIT, buildPrompt, draftRequest, SYSTEM_PROMPT, type DraftItem } from "@/lib/review-draft";

const item = (kind: string, title: string): DraftItem => ({ date: "2026-11-02", title, tags: ["shipped"], size: 3, impact: null, who: null, kind });
const items = [item("win", "Shipped export"), item("refund", "Broke staging")];

describe("AI review draft rules", () => {
  it("limits drafts to 10 a day", () => expect(AI_DAILY_LIMIT).toBe(10));
  it("includes refunds only for Promo case", () => {
    expect(buildPrompt(items, "promo", "2026-11-01", "2026-11-30").user).toContain("Broke staging");
    expect(buildPrompt(items, "star", "2026-11-01", "2026-11-30").user).not.toContain("Broke staging");
    expect(buildPrompt(items, "cv", "2026-11-01", "2026-11-30").user).not.toContain("Broke staging");
  });
  it("tells the model to insert [add number]", () => expect(SYSTEM_PROMPT).toContain("[add number]"));
  it("rejects extra fields like item text", () => {
    expect(draftRequest.safeParse({ from: "2026-11-01", to: "2026-11-30", format: "star", items: ["x"] }).success).toBe(false);
  });
  it("rejects from after to", () => {
    expect(draftRequest.safeParse({ from: "2026-12-01", to: "2026-11-30", format: "cv" }).success).toBe(false);
  });
});

import { parseSharpen, sharpenRequest, SHARPEN_SYSTEM } from "@/lib/review-draft";
describe("sharpen", () => {
  it("accepts only mode + id", () => {
    const id = "6f1c2b9e-1a2b-4c3d-8e9f-0a1b2c3d4e5f";
    expect(sharpenRequest.safeParse({ mode: "sharpen", id }).success).toBe(true);
    expect(sharpenRequest.safeParse({ mode: "sharpen", id, title: "x" }).success).toBe(false);
  });
  it("caps title at 80 chars", () => {
    const r = parseSharpen(JSON.stringify({ title: "a".repeat(120), impact: "i", question: "q?" }));
    expect(r?.title.length).toBe(80);
  });
  it("keeps the no-invented-numbers rule", () => {
    expect(SHARPEN_SYSTEM).toContain("[add number]");
  });
});
