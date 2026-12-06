import { SiteFooter } from "@/components/site-footer";
import type { CollectionSummary, ProductDetail } from "@/lib/catalog.server";
import { PageHeader } from "./product-page";
import { ProductTile } from "./product-tile";

export function CollectionPage({
  collection,
  products,
}: {
  collection: CollectionSummary;
  products: ProductDetail[];
}) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PageHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-8 pb-16">
        <p className="text-[0.6875rem] font-medium tracking-[0.22em] text-foreground/70 uppercase">
          Coleção
        </p>
        <h1 className="mt-2 font-display text-[clamp(1.875rem,8vw,3.25rem)] leading-[1.02] font-bold tracking-[-0.04em] text-balance">
          {collection.name}
        </h1>
        {collection.description ? (
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-foreground/80">{collection.description}</p>
        ) : null}
        {products.length ? (
          <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id} className="[&>a]:w-full sm:[&>a]:w-full">
                <ProductTile product={product} origin={`colecao:${collection.slug}`.slice(0, 80)} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 text-sm text-muted-foreground">Esta coleção ainda não tem produtos publicados.</p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
