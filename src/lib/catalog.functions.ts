import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { fetchDestinations, fetchFacets, runSearch } from "./catalog.server";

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
  .handler(async ({ data }) => runSearch(data));

/** The universes and categories a visitor can filter by. */
export const getCatalogFacets = createServerFn({ method: "GET" }).handler(async () =>
  fetchFacets(),
);

/** The stored universes for the Explore ring. */
export const getDestinationRecords = createServerFn({ method: "GET" }).handler(async () =>
  fetchDestinations(),
);
