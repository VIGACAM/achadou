import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Play, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/site-footer";
import { KIND_LABELS, formatPrice, resolveProductLink } from "@/features/search/intent";
import type { ProductDetail } from "@/lib/catalog.server";
import { cn } from "@/lib/utils";
import { track } from "@/lib/track";
import { ProductRow } from "./product-tile";

const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

export function PageHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-15 max-w-5xl items-center justify-between px-5">
        <Link to="/" aria-label="Achadou — início" className="rounded-md">
          <Logo />
        </Link>
        <Link to="/explorar" className="inline-flex h-11 items-center gap-1.5 text-sm font-medium text-accent">
          <ArrowLeft className="size-4" aria-hidden />
          Vitrine
        </Link>
      </div>
    </header>
  );
}

/** The public page of one product. The offer button uses the registered link exactly as saved. */
export function ProductPage({ product, related }: { product: ProductDetail; related: ProductDetail[] }) {
  const href = resolveProductLink(product.affiliateUrl);
  const video = resolveProductLink(product.videoUrl);
  const photos = [product.imageUrl, ...product.gallery].filter((item): item is string => Boolean(item));
  const [photo, setPhoto] = useState(0);
  const current = photos[photo] ?? photos[0];
  const marketplace = product.marketplaceName ?? undefined;

  useEffect(() => {
    setPhoto(0);
    track("product_view", { productId: product.id });
  }, [product.id]);
  useEffect(() => {
    if (related.length) track("recommendation_view", { productId: product.id, detail: "relacionados" });
  }, [product.id, related.length]);

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url });
        track("product_share", { productId: product.id, detail: "nativo" });
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado.");
      track("product_share", { productId: product.id, detail: "copiar" });
    } catch {
      // Sharing was cancelled or is blocked: nothing to do.
    }
  };

  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <PageHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-5 pt-6 pb-32 md:pb-16">
        <div className="md:grid md:grid-cols-2 md:gap-10">
          <div>
            <div className="aspect-square overflow-hidden rounded-3xl bg-card">
              {current ? (
                <img
                  src={current}
                  alt={product.name}
                  width={900}
                  height={900}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full object-cover"
                />
              ) : (
                <div className="grid size-full place-items-center font-display text-6xl font-bold text-foreground/15">
                  a.
                </div>
              )}
            </div>
            {photos.length > 1 ? (
              <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
                {photos.map((item, index) => (
                  <li key={item} className="shrink-0">
                    <button
                      type="button"
                      aria-label={`Foto ${index + 1}`}
                      aria-pressed={index === photo}
                      onClick={() => setPhoto(index)}
                      className={cn(
                        "size-16 overflow-hidden rounded-xl border-2",
                        index === photo ? "border-accent" : "border-transparent",
                      )}
                    >
                      <img src={item} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>

          <div className="mt-6 md:mt-0">
            <p className="text-[0.6875rem] font-medium tracking-[0.16em] text-muted-foreground uppercase">
              {[product.marketplaceName, product.categoryName, KIND_LABELS[product.kind]]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <h1 className="mt-2 font-display text-[clamp(1.75rem,7vw,2.75rem)] leading-[1.05] font-bold tracking-[-0.03em] text-balance">
              {product.name}
            </h1>
            {product.shortDescription ? (
              <p className="mt-3 text-base leading-relaxed text-foreground/80">{product.shortDescription}</p>
            ) : null}
            {product.price !== null ? (
              <div className="mt-5">
                <p className="flex flex-wrap items-baseline gap-x-3">
                  <span className="font-display text-3xl font-bold text-primary">
                    {formatPrice(product.price, product.currency)}
                  </span>
                  {product.previousPrice !== null && product.previousPrice > product.price ? (
                    <span className="text-sm text-muted-foreground line-through">
                      {formatPrice(product.previousPrice, product.currency)}
                    </span>
                  ) : null}
                </p>
                {product.priceUpdatedAt ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Preço conferido em {dateFormat.format(new Date(product.priceUpdatedAt))}. Pode ter
                    mudado na loja.
                  </p>
                ) : null}
              </div>
            ) : null}

            <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border bg-background/95 px-5 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md md:static md:mt-7 md:border-0 md:bg-transparent md:p-0">
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener sponsored nofollow"
                  onClick={() =>
                    track("outbound_click", {
                      productId: product.id,
                      detail: "pagina",
                      ...(marketplace ? { marketplace } : {}),
                    })
                  }
                  className="flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-foreground"
                >
                  <span className="truncate">
                    {product.marketplaceName ? `Ver oferta na ${product.marketplaceName}` : "Ver oferta"}
                  </span>
                  <ArrowUpRight className="size-[1.125rem] shrink-0" strokeWidth={2.25} aria-hidden />
                </a>
              ) : (
                <p className="flex h-14 flex-1 items-center justify-center text-sm text-muted-foreground">
                  Link em breve.
                </p>
              )}
              <button
                type="button"
                onClick={() => void share()}
                aria-label="Compartilhar"
                className="grid size-14 shrink-0 place-items-center rounded-full border border-accent/55 text-accent"
              >
                <Share2 className="size-5" aria-hidden />
              </button>
            </div>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(product.name)}%20`}
              target="_blank"
              rel="noopener"
              onClick={(event) => {
                event.currentTarget.href = `https://wa.me/?text=${encodeURIComponent(`${product.name} ${window.location.href}`)}`;
                track("product_share", { productId: product.id, detail: "whatsapp" });
              }}
              className="mt-4 inline-flex h-11 items-center text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              Enviar pelo WhatsApp
            </a>

            {product.description ? (
              <p className="mt-6 text-sm leading-relaxed whitespace-pre-line text-foreground/80">
                {product.description}
              </p>
            ) : null}
            {product.features.length ? (
              <ul className="mt-6 space-y-2 text-sm text-foreground/85">
                {product.features.map((feature) => (
                  <li key={feature} className="flex gap-2.5">
                    <span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
            ) : null}
            {video ? (
              <a
                href={video}
                target="_blank"
                rel="noopener"
                onClick={() => track("video_play", { productId: product.id })}
                className="mt-6 inline-flex h-11 items-center gap-2 text-sm font-medium text-accent"
              >
                <Play className="size-3.5 fill-current" aria-hidden />
                Assistir ao vídeo
              </a>
            ) : null}
            <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
              Link de afiliado: ao comprar por ele, a Achadou pode receber uma comissão, sem custo
              extra para você.
            </p>
          </div>
        </div>
        <ProductRow title="Você também pode gostar" products={related} origin="relacionados" />
      </main>
      <SiteFooter />
    </div>
  );
}
