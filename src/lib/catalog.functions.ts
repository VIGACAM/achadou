import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  fetchCollectionPage,
  fetchDestinations,
  fetchDiscovery,
  fetchFacets,
  fetchProductPage,
  runSearch,
} from "./catalog.server";
import { allowRequest, requestOrigin } from "./shield.server";

const slug = z.string().max(80).nullable();
const querySchema = z.object({
  q: z.string().max(200),
  marketplace: slug,
  category: slug,
  kind: slug,
  priceMax: z.number().nonnegative().nullable(),
  offset: z.number().int().min(0).max(5000),
});

/** Published products matching a search, one page at a time. */
export const searchCatalog = createServerFn({ method: "GET" })
  .inputValidator((data) => querySchema.parse(data))
  .handler(async ({ data }) => {
    // 90 searches a minute is far above what typing produces, even on a shared mobile network.
    if (!(await allowRequest("search", 90, 60))) {
      return { items: [], total: 0, nextOffset: null, error: true, limited: true };
    }
    return runSearch(data);
  });

/** The universes and categories a visitor can filter by. */
export const getCatalogFacets = createServerFn({ method: "GET" }).handler(async () =>
  fetchFacets(),
);

/** The stored universes for the Explore ring. */
export const getDestinationRecords = createServerFn({ method: "GET" }).handler(async () =>
  fetchDestinations(),
);

const slugInput = z.object({ slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/) });

/** One published product with its related products, or null when it is not public. */
export const getProductPage = createServerFn({ method: "GET" })
  .inputValidator((data) => slugInput.parse(data))
  .handler(async ({ data }) => {
    if (!(await allowRequest("page", 180, 60))) return null;
    const page = await fetchProductPage(data.slug);
    return page ? { ...page, origin: requestOrigin() } : null;
  });

/** One published collection with its products, or null when it is not public. */
export const getCollectionPage = createServerFn({ method: "GET" })
  .inputValidator((data) => slugInput.parse(data))
  .handler(async ({ data }) => {
    if (!(await allowRequest("page", 180, 60))) return null;
    const page = await fetchCollectionPage(data.slug);
    return page ? { ...page, origin: requestOrigin() } : null;
  });

/** The rows above the showcase. */
export const getDiscovery = createServerFn({ method: "GET" }).handler(async () => fetchDiscovery());
