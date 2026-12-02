import { describe, expect, it } from "vitest";
import { parsePrice } from "@/features/admin/format";

describe("price typed in the panel", () => {
  it("is optional", () => {
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("   ")).toBeNull();
  });

  it("accepts the Brazilian format", () => {
    expect(parsePrice("49,90")).toBe(49.9);
    expect(parsePrice("R$ 1.299,90")).toBe(1299.9);
    expect(parsePrice("50")).toBe(50);
  });

  it("refuses anything that is not a price", () => {
    expect(parsePrice("grátis")).toBe("invalid");
    expect(parsePrice("-5")).toBe("invalid");
  });
});
