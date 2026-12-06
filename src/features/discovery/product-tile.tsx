import { Link } from "@tanstack/react-router";
import { formatPrice } from "@/features/search/intent";
import type { ProductDetail } from "@/lib/catalog.server";
import { track } from "@/lib/track";

/** A compact card that opens the product's own page. `origin` says which row it was shown in. */
export function ProductTile({ product, origin }: { product: ProductDetail; origin: string }) {
  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      onClick={() => track("recommendation_click", { productId: product.id, detail: origin })}
      className="group block w-40 shrink-0 snap-start rounded-2xl outline-hidden focus-visible:ring-2 focus-visible:ring-accent sm:w-48"
    >
      <div className="aspect-square overflow-hidden rounded-2xl bg-card">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            width={400}
            height={400}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="grid size-full place-items-center font-display text-3xl font-bold text-foreground/15">
            a.
          </div>
        )}
      </div>
      <p className="mt-2.5 line-clamp-2 text-sm leading-snug font-medium text-foreground">{product.name}</p>
      {product.price !== null ? (
        <p className="mt-1 font-display text-base font-bold text-primary">
          {formatPrice(product.price, product.currency)}
        </p>
      ) : null}
    </Link>
  );
}

export function ProductRow({
  title,
  products,
  origin,
}: {
  title: string;
  products: ProductDetail[];
  origin: string;
}) {
  if (!products.length) return null;
  return (
    <section aria-label={title} className="mt-10">
      <h2 className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">
        {title}
      </h2>
      <div className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
        {products.map((product) => (
          <ProductTile key={product.id} product={product} origin={origin} />
        ))}
      </div>
    </section>
  );
}
