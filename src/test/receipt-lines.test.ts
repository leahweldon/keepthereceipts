import { describe, expect, it } from "vitest";
import { orderLine, tabSubtotal } from "@/lib/receipt-format";

describe("receipt lines", () => {
  it("pads order number to 4 digits and formats dd/mm/yyyy hh:mm", () => {
    expect(orderLine(42, new Date(2026, 10, 12, 9, 5), "Leah")).toBe("ORDER #0042 · 12/11/2026 09:05 · CASHIER: LEAH");
  });
  it("uses ITEM and PERSON when exactly one", () => {
    expect(tabSubtotal(1, 1)).toBe("1 ITEM · 1 PERSON");
    expect(tabSubtotal(5, 3)).toBe("5 ITEMS · 3 PEOPLE");
  });
});
