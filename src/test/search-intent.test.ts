import { describe, expect, it } from "vitest";
import { interpretQuery, resolveProductLink } from "@/features/search/intent";
import { parseShowcaseSearch } from "@/features/search/search-params";

describe("product links", () => {
  it("sends the visitor to the registered link with every affiliate parameter untouched", () => {
    const url = "https://shopee.com.br/p/123?utm_source=an_1&aff_id=abc%20def&sub=x#oferta";
    expect(resolveProductLink(url)).toBe(url);
  });

  it("never redirects without a full https link", () => {
    expect(resolveProductLink(null)).toBeNull();
    expect(resolveProductLink("  ")).toBeNull();
    expect(resolveProductLink("shopee.com.br/p/1")).toBeNull();
    expect(resolveProductLink("http://shopee.com.br/p/1")).toBeNull();
    expect(resolveProductLink("javascript:alert(1)")).toBeNull();
  });
});

describe("search intent", () => {
  it("reads a price ceiling from the visitor's words", () => {
    expect(interpretQuery("Produtos de até 50 reais").priceMax).toBe(50);
    expect(interpretQuery("presente por menos de R$ 99,90").priceMax).toBe(99.9);
  });

  it("finds no price ceiling when none was asked for", () => {
    expect(interpretQuery("fone para academia").priceMax).toBeNull();
    expect(interpretQuery("iphone 15").priceMax).toBeNull();
  });
});

describe("showcase address", () => {
  it("keeps only valid filters", () => {
    expect(parseShowcaseSearch({ q: " fone ", universo: "shopee", ate: 50, x: 1 })).toEqual({
      q: "fone",
      universo: "shopee",
      ate: 50,
    });
    expect(parseShowcaseSearch({ q: 3, ate: -1 })).toEqual({});
  });
});
