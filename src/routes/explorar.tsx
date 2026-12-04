import { createFileRoute } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { Showcase } from "@/features/search/components/showcase";
import { catalogQuery, facetsQuery } from "@/features/search/queries";
import { parseShowcaseSearch } from "@/features/search/search-params";

const TITLE = "Vitrine Achadou — encontre o seu próximo achado";
const DESCRIPTION =
  "Busque entre os produtos, cursos e ofertas selecionados pela Achadou e vá direto para a oferta.";

export const Route = createFileRoute("/explorar")({
  validateSearch: parseShowcaseSearch,
  loaderDeps: ({ search }) => search,
  // The first page travels with the page itself, so the browser starts from what the server drew.
  loader: async ({ context, deps }) => {
    const [first, facets] = await Promise.all([
      context.queryClient.ensureInfiniteQueryData(catalogQuery(deps)),
      context.queryClient.ensureQueryData(facetsQuery),
    ]);
    return { first, facets };
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Showcase,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});
