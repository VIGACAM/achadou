import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { CollectionPage } from "@/features/discovery/collection-page";
import { collectionQuery } from "@/features/search/queries";

export const Route = createFileRoute("/colecao/$slug")({
  loader: async ({ context, params }) => {
    if (!/^[a-z0-9-]{1,200}$/.test(params.slug)) throw notFound();
    const page = await context.queryClient.ensureQueryData(collectionQuery(params.slug));
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Coleção — Achadou" }, { name: "robots", content: "noindex" }] };
    }
    const { collection, origin } = loaderData;
    const title = `${collection.name} — Achadou`;
    const description = (collection.description || `Achados da coleção ${collection.name}.`).slice(0, 160);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: `${origin}/colecao/${collection.slug}` }],
    };
  },
  component: CollectionRoute,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function CollectionRoute() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(collectionQuery(slug));
  if (!data) return <RouteNotFound />;
  return <CollectionPage collection={data.collection} products={data.products} />;
}
