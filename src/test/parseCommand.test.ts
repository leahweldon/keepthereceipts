import { describe, expect, it } from "vitest";
import { parseCommand, previewLine } from "@/lib/parseCommand";

describe("parseCommand", () => {
  it("parses a valid item", () => {
    const r = parseCommand("shipped auth refactor #shipped !4 @Aoife +share");
    expect(r).toEqual({ type: "item", item: { title: "Shipped auth refactor", tags: ["shipped"], size: 4, who: "Aoife", shared: true, kind: "win" } });
    if (r.type === "item") expect(previewLine(r.item)).toBe("Shipped auth refactor · SHIPPED · ★★★★ · with Aoife · shared");
  });
  it("defaults size to 3 and private", () => {
    const r = parseCommand("fixed a bug #fixed");
    expect(r.type === "item" && r.item.size).toBe(3);
    expect(r.type === "item" && r.item.shared).toBe(false);
  });
  it("rejects unknown tags", () => {
    const r = parseCommand("did stuff #rockstar");
    expect(r.type).toBe("error");
    expect(r.type === "error" && r.errors[0]).toMatch(/Unknown tag #rockstar/);
  });
  it("rejects size out of range", () => {
    expect(parseCommand("x #led !6").type).toBe("error");
    expect(parseCommand("x #led !0").type).toBe("error");
  });
  it("requires a title", () => {
    const r = parseCommand("#shipped !4 +share");
    expect(r.type === "error" && r.errors).toContain("Add a title.");
  });
  it("refund: prefix makes a refund", () => {
    const r = parseCommand("refund: broke prod #learned");
    expect(r.type === "item" && r.item.kind).toBe("refund");
    expect(r.type === "item" && r.item.title).toBe("Broke prod");
  });
  it("+share flag shares", () => {
    const r = parseCommand("led standup #led +share");
    expect(r.type === "item" && r.item.shared).toBe(true);
  });
  it("parses slash commands", () => {
    expect(parseCommand("/year")).toEqual({ type: "command", command: "year" });
    expect(parseCommand("/nope").type).toBe("error");
  });
});
