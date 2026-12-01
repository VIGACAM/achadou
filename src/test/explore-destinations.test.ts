import { describe, expect, it } from "vitest";
import {
  getDestinations,
  resolveDestinationLink,
  type Destination,
} from "@/features/explore/destinations";

const base: Destination = {
  id: "shopee",
  name: "Shopee",
  description: "",
  ctaLabel: "Explorar Shopee",
  url: "https://shopee.com.br/loja?utm_source=an_123&aff_id=abc%20def#ofertas",
  target: "external",
  glow: "#FF641F",
  colors: [],
  order: 1,
  active: true,
  status: "available",
};

describe("destination links", () => {
  it("keeps every affiliate parameter of the registered address", () => {
    expect(resolveDestinationLink(base)).toEqual({ href: base.url, external: true });
  });

  it("never redirects a destination without a valid link", () => {
    expect(resolveDestinationLink({ ...base, url: null })).toBeNull();
    expect(resolveDestinationLink({ ...base, url: "   " })).toBeNull();
    expect(resolveDestinationLink({ ...base, url: "shopee" })).toBeNull();
    expect(resolveDestinationLink({ ...base, url: "javascript:alert(1)" })).toBeNull();
    expect(resolveDestinationLink({ ...base, url: "http://shopee.com.br" })).toBeNull();
  });

  it("never redirects a locked destination, even with a link", () => {
    expect(resolveDestinationLink({ ...base, status: "coming_soon" })).toBeNull();
  });

  it("only lets internal destinations navigate inside the site", () => {
    const search: Destination = { ...base, target: "internal", url: "/busca?q=fone" };
    expect(resolveDestinationLink(search)).toEqual({ href: "/busca?q=fone", external: false });
    expect(resolveDestinationLink({ ...search, url: "//evil.example" })).toBeNull();
  });
});

describe("destination list", () => {
  it("hides inactive destinations and follows the display order", () => {
    const list = getDestinations([
      { ...base, id: "c", order: 3 },
      { ...base, id: "off", order: 2, active: false },
      { ...base, id: "a", order: 1 },
    ]);
    expect(list.map((item) => item.id)).toEqual(["a", "c"]);
  });

  it("opens with Shopee, Hotmart and the Achadou showcase available and the others locked", () => {
    const status = Object.fromEntries(getDestinations().map((item) => [item.id, item.status]));
    expect(status).toEqual({
      shopee: "available",
      hotmart: "available",
      "mercado-livre": "coming_soon",
      "tiktok-shop": "coming_soon",
      achadou: "available",
    });
  });
});
