import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { ProductPage } from "@/features/discovery/product-page";
import { productQuery } from "@/features/search/queries";

export const Route = createFileRoute("/produto/$slug")({
  loader: async ({ context, params }) => {
    if (!/^[a-z0-9-]{1,200}$/.test(params.slug)) throw notFound();
    const page = await context.queryClient.ensureQueryData(productQuery(params.slug));
    if (!page) throw notFound();
    return page;
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Produto — Achadou" }, { name: "robots", content: "noindex" }] };
    }
    const { product, origin } = loaderData;
    const title = `${product.name} — Achadou`;
    const description = (
      product.shortDescription ||
      product.description ||
      "Veja este achado e vá direto para a oferta."
    ).slice(0, 160);
    const url = `${origin}/produto/${product.slug}`;
    const image = product.imageUrl
      ? product.imageUrl.startsWith("/")
        ? `${origin}${product.imageUrl}`
        : product.imageUrl
      : null;
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: image ? "summary_large_image" : "summary" },
        ...(image
          ? [
              { property: "og:image", content: image },
              { name: "twitter:image", content: image },
            ]
          : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          // Only what is registered: no ratings, stock or reviews are claimed.
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name: product.name,
            sku: product.code,
            url,
            ...(description ? { description } : {}),
            ...(image ? { image } : {}),
            ...(product.price !== null
              ? {
                  offers: {
                    "@type": "Offer",
                    price: product.price,
                    priceCurrency: product.currency,
                    url,
                  },
                }
              : {}),
          }).replace(/</g, "\\u003c"),
        },
      ],
    };
  },
  component: ProductRoute,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ProductRoute() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(productQuery(slug));
  if (!data) return <RouteNotFound />;
  return <ProductPage product={data.product} related={data.related} />;
}
