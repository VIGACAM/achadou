import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import {
  getCatalogFacets,
  getCollectionPage,
  getDestinationRecords,
  getDiscovery,
  getProductPage,
  searchCatalog,
} from "@/lib/catalog.functions";
import { interpretQuery } from "./intent";
import type { ShowcaseSearch } from "./search-params";

export function catalogQuery(search: ShowcaseSearch) {
  const q = search.q ?? "";
  const params = {
    q,
    marketplace: search.universo ?? null,
    category: search.categoria ?? null,
    kind: search.tipo ?? null,
    priceMax: search.ate ?? interpretQuery(q).priceMax,
  };
  return infiniteQueryOptions({
    queryKey: ["catalog", params],
    queryFn: ({ pageParam }) => searchCatalog({ data: { ...params, offset: pageParam } }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset,
    staleTime: 30_000,
  });
}

export const facetsQuery = queryOptions({
  queryKey: ["catalog-facets"],
  queryFn: () => getCatalogFacets(),
  staleTime: 60_000,
});

export const destinationsQuery = queryOptions({
  queryKey: ["destinations"],
  queryFn: () => getDestinationRecords(),
  staleTime: 60_000,
});

export const discoveryQuery = queryOptions({
  queryKey: ["catalog-discovery"],
  queryFn: () => getDiscovery(),
  staleTime: 60_000,
});

export const productQuery = (slug: string) =>
  queryOptions({
    queryKey: ["catalog-product", slug],
    queryFn: () => getProductPage({ data: { slug } }),
    staleTime: 30_000,
  });

export const collectionQuery = (slug: string) =>
  queryOptions({
    queryKey: ["catalog-collection", slug],
    queryFn: () => getCollectionPage({ data: { slug } }),
    staleTime: 30_000,
  });
