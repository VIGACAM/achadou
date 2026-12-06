import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { discoveryQuery } from "@/features/search/queries";
import type { DiscoverySection } from "@/lib/catalog.server";
import { track } from "@/lib/track";
import { ProductRow } from "./product-tile";

/** The rows above the showcase: featured, most visited and collections, as set in the panel. */
export function DiscoveryRows({ initial }: { initial: DiscoverySection[] }) {
  const { data } = useQuery({ ...discoveryQuery, initialData: initial });
  const shown = data.length > 0;
  useEffect(() => {
    if (shown) track("recommendation_view", { detail: "vitrine" });
  }, [shown]);

  return (
    <>
      {data.map((section) =>
        section.key === "collections" ? (
          <section key={section.key} aria-label={section.title} className="mt-10">
            <h2 className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">
              {section.title}
            </h2>
            <ul className="-mx-5 mt-4 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:none]">
              {section.collections.map((collection) => (
                <li key={collection.slug} className="shrink-0 snap-start">
                  <Link
                    to="/colecao/$slug"
                    params={{ slug: collection.slug }}
                    className="relative flex h-28 w-56 items-end overflow-hidden rounded-2xl border border-border bg-card p-4 outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {collection.imageUrl ? (
                      <img
                        src={collection.imageUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 size-full object-cover opacity-45"
                      />
                    ) : null}
                    <span className="relative font-display text-lg leading-tight font-bold tracking-[-0.02em]">
                      {collection.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : (
          <ProductRow
            key={section.key}
            title={section.title}
            products={section.products}
            origin={section.key}
          />
        ),
      )}
    </>
  );
}
