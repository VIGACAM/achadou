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
  slug: string;
  gallery: string[];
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
  /** True when this visitor searched too many times in a row and must wait a moment. */
  limited?: boolean;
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
      slug: row.slug,
      gallery: row.gallery ?? [],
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

const PRODUCT_COLUMNS =
  "id, code, name, slug, short_description, description, kind, affiliate_url, price, previous_price, currency, price_updated_at, image_url, gallery, video_url, features, tags, featured, updated_at, marketplaces(name), categories(name)";

export interface ProductDetail extends CatalogProduct {
  priceUpdatedAt: string | null;
  updatedAt: string;
}

type ProductRow = {
  id: string;
  code: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  kind: string;
  affiliate_url: string | null;
  price: number | null;
  previous_price: number | null;
  currency: string;
  price_updated_at: string | null;
  image_url: string | null;
  gallery: string[] | null;
  video_url: string | null;
  features: string[] | null;
  tags: string[] | null;
  featured: boolean;
  updated_at: string;
  marketplaces: { name: string } | null;
  categories: { name: string } | null;
};

const toDetail = (row: ProductRow): ProductDetail => ({
  id: row.id,
  code: row.code,
  name: row.name,
  slug: row.slug,
  gallery: row.gallery ?? [],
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
  marketplaceName: row.marketplaces?.name ?? null,
  categoryName: row.categories?.name ?? null,
  priceUpdatedAt: row.price_updated_at,
  updatedAt: row.updated_at,
});

/** Published products for a list of ids, in the order given. Ids that are not published are dropped. */
async function fetchByIds(ids: string[]): Promise<ProductDetail[]> {
  if (!ids.length) return [];
  const { data, error } = await publicClient().from("products").select(PRODUCT_COLUMNS).in("id", ids);
  if (error) {
    console.error("products read failed", error.message);
    return [];
  }
  const byId = new Map((data ?? []).map((row) => [row.id, toDetail(row as ProductRow)]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

export async function fetchProductPage(slug: string) {
  const client = publicClient();
  const { data, error } = await client.from("products").select(PRODUCT_COLUMNS).eq("slug", slug).maybeSingle();
  if (error) throw new Error("Product read failed");
  if (!data) return null;
  const related = await client.rpc("related_product_ids", { _slug: slug, _limit: 8 });
  return {
    product: toDetail(data as ProductRow),
    related: await fetchByIds((related.data ?? []).map((row) => row.id)),
  };
}

export interface CollectionSummary {
  slug: string;
  name: string;
  description: string;
  imageUrl: string | null;
}

export async function fetchCollectionPage(slug: string) {
  const client = publicClient();
  const { data, error } = await client
    .from("collections")
    .select("slug, name, description, image_url")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw new Error("Collection read failed");
  if (!data) return null;
  const ids = await client.rpc("collection_product_ids", { _slug: slug, _limit: 60 });
  const collection: CollectionSummary = {
    slug: data.slug,
    name: data.name,
    description: data.description,
    imageUrl: data.image_url,
  };
  return { collection, products: await fetchByIds((ids.data ?? []).map((row) => row.id)) };
}

export type DiscoverySection =
  | { key: "featured" | "popular"; title: string; products: ProductDetail[] }
  | { key: "collections"; title: string; collections: CollectionSummary[] };

/** The rows shown above the showcase, in the order and with the titles set in the panel. Empty rows are left out. */
export async function fetchDiscovery(): Promise<DiscoverySection[]> {
  const client = publicClient();
  const { data: sections } = await client
    .from("discovery_sections")
    .select("key, title")
    .eq("enabled", true)
    .order("sort_order");
  const seen = new Set<string>();
  const result: DiscoverySection[] = [];
  for (const section of sections ?? []) {
    if (section.key === "collections") {
      const { data } = await client
        .from("collections")
        .select("slug, name, description, image_url")
        .order("sort_order")
        .order("name")
        .limit(12);
      const collections = (data ?? []).map((item) => ({
        slug: item.slug,
        name: item.name,
        description: item.description,
        imageUrl: item.image_url,
      }));
      if (collections.length) result.push({ key: "collections", title: section.title, collections });
      continue;
    }
    let products: ProductDetail[] = [];
    if (section.key === "featured") {
      const { data } = await client
        .from("products")
        .select(PRODUCT_COLUMNS)
        .eq("featured", true)
        .order("created_at", { ascending: false })
        .limit(12);
      products = (data ?? []).map((row) => toDetail(row as ProductRow));
    } else if (section.key === "popular") {
      const { data } = await client.rpc("popular_product_ids", { _days: 7, _limit: 12 });
      products = await fetchByIds((data ?? []).map((row) => row.id));
    }
    // The same product is not repeated from one row to the next.
    products = products.filter((item) => !seen.has(item.id));
    for (const item of products) seen.add(item.id);
    if ((section.key === "featured" || section.key === "popular") && products.length) {
      result.push({ key: section.key, title: section.title, products });
    }
  }
  return result;
}

/** Everything public that search engines may list. Drafts and archived products never appear. */
export async function fetchSitemapEntries() {
  const client = publicClient();
  const [products, collections] = await Promise.all([
    client.from("products").select("slug, updated_at").order("updated_at", { ascending: false }).limit(5000),
    client.from("collections").select("slug, updated_at").limit(500),
  ]);
  return { products: products.data ?? [], collections: collections.data ?? [] };
}
