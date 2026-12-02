import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

type SearchArgs = Database["public"]["Functions"]["search_products"]["Args"];

export const PAGE_SIZE = 24;

/** Anonymous client: it can only read what the public policies allow (published products, visible universes). */
export function publicClient() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Backend is not configured");
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
          headers.delete("Authorization");
        }
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export interface CatalogQuery {
  q: string;
  marketplace: string | null;
  category: string | null;
  kind: string | null;
  priceMax: number | null;
  offset: number;
}

export interface CatalogProduct {
  id: string;
  code: string;
  name: string;
  shortDescription: string;
  description: string;
  kind: string;
  affiliateUrl: string | null;
  price: number | null;
  previousPrice: number | null;
  currency: string;
  imageUrl: string | null;
  videoUrl: string | null;
  features: string[];
  tags: string[];
  featured: boolean;
  marketplaceName: string | null;
  categoryName: string | null;
}

export interface CatalogPage {
  items: CatalogProduct[];
  total: number;
  nextOffset: number | null;
  error: boolean;
}

const toNumber = (value: unknown) => (value === null || value === undefined ? null : Number(value));

export async function runSearch(query: CatalogQuery): Promise<CatalogPage> {
  const args: SearchArgs = { _q: query.q, _limit: PAGE_SIZE, _offset: query.offset };
  if (query.marketplace) args._marketplace = query.marketplace;
  if (query.category) args._category = query.category;
  if (query.kind) args._kind = query.kind;
  if (query.priceMax !== null) args._price_max = query.priceMax;

  const { data, error } = await publicClient().rpc("search_products", args);
  if (error) {
    console.error("search_products failed", error.message);
    return { items: [], total: 0, nextOffset: null, error: true };
  }
  const rows = data ?? [];
  const total = Number(rows[0]?.total ?? 0);
  const next = query.offset + rows.length;
  return {
    items: rows.map((row) => ({
      id: row.id,
      code: row.code,
      name: row.name,
      shortDescription: row.short_description,
      description: row.description,
      kind: row.kind,
      affiliateUrl: row.affiliate_url,
      price: toNumber(row.price),
      previousPrice: toNumber(row.previous_price),
      currency: row.currency,
      imageUrl: row.image_url,
      videoUrl: row.video_url,
      features: row.features ?? [],
      tags: row.tags ?? [],
      featured: row.featured,
      marketplaceName: row.marketplace_name,
      categoryName: row.category_name,
    })),
    total,
    nextOffset: next < total ? next : null,
    error: false,
  };
}

export async function fetchFacets() {
  const client = publicClient();
  const [marketplaces, categories] = await Promise.all([
    client.from("marketplaces").select("slug, name, target").order("sort_order"),
    client.from("categories").select("slug, name").order("sort_order").order("name"),
  ]);
  return {
    marketplaces: (marketplaces.data ?? [])
      .filter((item) => item.target === "external")
      .map((item) => ({ slug: item.slug, name: item.name })),
    categories: (categories.data ?? []).map((item) => ({ slug: item.slug, name: item.name })),
  };
}

export async function fetchDestinations() {
  const { data, error } = await publicClient()
    .from("marketplaces")
    .select(
      "slug, name, category, description, image_url, glow, cta_label, url, target, sort_order, status, active",
    )
    .order("sort_order");
  if (error) {
    console.error("marketplaces read failed", error.message);
    return [];
  }
  return data ?? [];
}
