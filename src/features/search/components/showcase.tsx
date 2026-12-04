import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import { ArrowUpRight, Play, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Logo } from "@/components/brand/logo";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import type { CatalogProduct } from "@/lib/catalog.server";
import { cn } from "@/lib/utils";
import { KIND_LABELS, formatPrice, interpretQuery, resolveProductLink } from "../intent";
import { catalogQuery, facetsQuery } from "../queries";
import { buildShowcaseSearch, type ShowcaseSearch } from "../search-params";

const routeApi = getRouteApi("/explorar");
const PRICE_STEPS = [50, 100, 200, 500];
const SUGGESTIONS = ["fone", "celular", "curso", "e-book", "presente"];

/** Achadou Search: the showcase of registered products. Every card leads to its own registered link. */
export function Showcase() {
  const search = routeApi.useSearch();
  const navigate = routeApi.useNavigate();
  const loaded = routeApi.useLoaderData();
  const { data: facets } = useQuery({ ...facetsQuery, initialData: loaded.facets });
  const { data, isFetching, isPlaceholderData, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useInfiniteQuery({
      ...catalogQuery(search),
      initialData: loaded.first,
      placeholderData: keepPreviousData,
    });

  const [text, setText] = useState(search.q ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewing, setViewing] = useState<CatalogProduct | null>(null);

  const update = (changes: Partial<Record<keyof ShowcaseSearch, string | number | undefined>>) => {
    const merged = { ...search, ...changes };
    void navigate({
      to: ".",
      search: buildShowcaseSearch({
        q: typeof merged.q === "string" ? merged.q : undefined,
        universo: typeof merged.universo === "string" ? merged.universo : undefined,
        categoria: typeof merged.categoria === "string" ? merged.categoria : undefined,
        tipo: typeof merged.tipo === "string" ? merged.tipo : undefined,
        ate: typeof merged.ate === "number" ? merged.ate : undefined,
      }),
      replace: true,
      resetScroll: false,
    });
  };

  // Going back or opening a shared address brings its words into the field.
  useEffect(() => {
    setText((current) => (current.trim() === (search.q ?? "") ? current : (search.q ?? "")));
  }, [search.q]);

  // Typing searches on its own after a short pause.
  useEffect(() => {
    const next = text.trim();
    if (next === (search.q ?? "")) return;
    const timer = window.setTimeout(() => update({ q: next || undefined }), 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  const pages = data?.pages ?? [];
  const items = pages.flatMap((page) => page.items);
  const total = pages[0]?.total ?? 0;
  const failed = pages[0]?.error ?? false;
  const understood = search.ate ? null : interpretQuery(search.q ?? "").priceMax;
  const activeFilters = [search.universo, search.categoria, search.tipo, search.ate].filter(
    Boolean,
  ).length;
  const filtering = Boolean(search.q) || activeFilters > 0;
  const nameOf = (list: { slug: string; name: string }[], slug: string) =>
    list.find((item) => item.slug === slug)?.name ?? slug;

  return (
    <div className="min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-15 max-w-6xl items-center justify-between px-5">
          <Link
            to="/"
            aria-label="Achadou — início"
            className="rounded-md outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Logo />
          </Link>
          <p className="text-[0.6875rem] font-medium tracking-[0.22em] text-foreground/70 uppercase">
            Achadou <span className="text-primary">/</span> Search
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-5 pt-8 pb-[calc(4rem+env(safe-area-inset-bottom))]">
        <h1 className="font-display text-[clamp(1.875rem,8vw,3.25rem)] leading-[1.02] font-bold tracking-[-0.04em] text-balance">
          O que você quer <span className="text-primary">encontrar?</span>
        </h1>

        <form
          role="search"
          className="mt-6 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            update({ q: text.trim() || undefined });
            (document.activeElement as HTMLElement | null)?.blur();
          }}
        >
          <label className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full border border-accent/45 bg-card px-5 transition-colors focus-within:border-accent">
            <Search className="size-[1.125rem] shrink-0 text-accent" strokeWidth={2.25} aria-hidden />
            <input
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              aria-label="Buscar produtos"
              placeholder="Fone, curso de inglês, até 50 reais…"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-hidden placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
            />
            {text ? (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setText("")}
                className="-mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground"
              >
                <X className="size-4" aria-hidden />
              </button>
            ) : null}
          </label>
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            aria-label={activeFilters ? `Filtros (${activeFilters} ativos)` : "Filtros"}
            className="relative grid size-14 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
          >
            <SlidersHorizontal className="size-[1.125rem]" aria-hidden />
            {activeFilters ? (
              <span className="absolute top-2 right-2 grid size-5 place-items-center rounded-full bg-accent text-[0.625rem] font-bold text-accent-foreground">
                {activeFilters}
              </span>
            ) : null}
          </button>
        </form>

        {activeFilters > 0 || understood ? (
          <ul className="mt-4 flex flex-wrap gap-2">
            {search.universo ? (
              <ActiveChip onRemove={() => update({ universo: undefined })}>
                {nameOf(facets.marketplaces, search.universo)}
              </ActiveChip>
            ) : null}
            {search.categoria ? (
              <ActiveChip onRemove={() => update({ categoria: undefined })}>
                {nameOf(facets.categories, search.categoria)}
              </ActiveChip>
            ) : null}
            {search.tipo ? (
              <ActiveChip onRemove={() => update({ tipo: undefined })}>
                {KIND_LABELS[search.tipo] ?? search.tipo}
              </ActiveChip>
            ) : null}
            {search.ate ? (
              <ActiveChip onRemove={() => update({ ate: undefined })}>
                Até {formatPrice(search.ate, "BRL")}
              </ActiveChip>
            ) : null}
            {understood ? (
              <li className="inline-flex h-9 items-center rounded-full border border-accent/40 px-3.5 text-xs text-accent">
                Entendi: até {formatPrice(understood, "BRL")}
              </li>
            ) : null}
          </ul>
        ) : null}

        <p className="mt-8 text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase" aria-live="polite">
          {failed
            ? "Busca indisponível"
            : filtering
              ? `${total} ${total === 1 ? "resultado" : "resultados"}`
              : total > 0
                ? "Últimas descobertas"
                : "Vitrine"}
        </p>

        {items.length > 0 ? (
          <>
            <ul
              className={cn(
                "mt-4 grid grid-cols-2 gap-x-3 gap-y-6 transition-opacity duration-300 sm:grid-cols-3 lg:grid-cols-4 lg:gap-x-5",
                isFetching && isPlaceholderData && "opacity-50",
              )}
            >
              {items.map((product, position) => (
                <li
                  key={product.id}
                  className="animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500 motion-reduce:animate-none"
                  style={{ animationDelay: `${Math.min(position % 24, 8) * 45}ms` }}
                >
                  <ProductCard
                    product={product}
                    eager={position < 2}
                    onView={() => setViewing(product)}
                  />
                </li>
              ))}
            </ul>
            {hasNextPage ? (
              <button
                type="button"
                onClick={() => void fetchNextPage()}
                disabled={isFetchingNextPage}
                className="mx-auto mt-10 flex h-13 items-center rounded-full border border-accent/55 px-8 text-sm font-medium text-accent disabled:opacity-60"
              >
                {isFetchingNextPage ? "Carregando…" : "Ver mais achados"}
              </button>
            ) : null}
          </>
        ) : (
          <div className="mx-auto mt-14 max-w-sm text-center">
            <p className="font-display text-2xl leading-tight font-bold tracking-[-0.03em]">
              {failed
                ? "Não consegui buscar agora."
                : filtering
                  ? "Nada encontrado por aqui."
                  : "A vitrine está sendo preparada."}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {failed
                ? "Tente de novo em instantes."
                : filtering
                  ? "Tente outras palavras ou remova algum filtro."
                  : "Os primeiros achados chegam em breve. Volte logo."}
            </p>
            {filtering && !failed ? (
              <>
                <ul className="mt-6 flex flex-wrap justify-center gap-2">
                  {SUGGESTIONS.map((word) => (
                    <li key={word}>
                      <button
                        type="button"
                        onClick={() => setText(word)}
                        className="h-10 rounded-full border border-border px-4 text-sm text-foreground/80"
                      >
                        {word}
                      </button>
                    </li>
                  ))}
                </ul>
                <Link
                  to="/explorar"
                  onClick={() => setText("")}
                  className="mt-6 inline-flex h-12 items-center rounded-full bg-accent px-6 text-sm font-semibold text-accent-foreground"
                >
                  Ver toda a vitrine
                </Link>
              </>
            ) : null}
          </div>
        )}

        <p className="mt-16 border-t border-border pt-6 text-center text-xs leading-relaxed text-muted-foreground">
          A Achadou reúne ofertas de outras lojas. Os links são de afiliado: ao comprar por eles,
          a Achadou pode receber uma comissão, sem custo extra para você.
        </p>
      </main>

      <Drawer open={filtersOpen} onOpenChange={setFiltersOpen} shouldScaleBackground={false}>
        <DrawerContent className="max-h-[85svh]">
          <DrawerHeader className="text-left">
            <DrawerTitle className="font-display text-xl">Filtros</DrawerTitle>
            <DrawerDescription>Escolha onde e o que procurar.</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-6 overflow-y-auto px-4 pb-4">
            <ChipGroup
              label="Universo"
              options={facets.marketplaces.map((item) => ({ value: item.slug, label: item.name }))}
              value={search.universo}
              onChange={(value) => update({ universo: value })}
            />
            {facets.categories.length ? (
              <ChipGroup
                label="Categoria"
                options={facets.categories.map((item) => ({ value: item.slug, label: item.name }))}
                value={search.categoria}
                onChange={(value) => update({ categoria: value })}
              />
            ) : null}
            <ChipGroup
              label="Tipo"
              options={Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label }))}
              value={search.tipo}
              onChange={(value) => update({ tipo: value })}
            />
            <ChipGroup
              label="Preço"
              options={PRICE_STEPS.map((step) => ({
                value: String(step),
                label: `Até ${formatPrice(step, "BRL")}`,
              }))}
              value={search.ate ? String(search.ate) : undefined}
              onChange={(value) => update({ ate: value ? Number(value) : undefined })}
            />
          </div>
          <div className="flex gap-2 border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <button
              type="button"
              onClick={() =>
                update({ universo: undefined, categoria: undefined, tipo: undefined, ate: undefined })
              }
              className="h-13 flex-1 rounded-full border border-border text-sm font-medium"
            >
              Limpar
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="h-13 flex-1 rounded-full bg-accent text-sm font-semibold text-accent-foreground"
            >
              Ver resultados
            </button>
          </div>
        </DrawerContent>
      </Drawer>

      <Drawer
        open={viewing !== null}
        onOpenChange={(open) => (open ? undefined : setViewing(null))}
        shouldScaleBackground={false}
      >
        <DrawerContent className="max-h-[92svh]">
          {viewing ? <QuickView product={viewing} /> : null}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function ActiveChip({ children, onRemove }: { children: React.ReactNode; onRemove: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onRemove}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent pr-2.5 pl-3.5 text-xs font-semibold text-accent-foreground"
      >
        {children}
        <X className="size-3.5" aria-hidden />
        <span className="sr-only">remover filtro</span>
      </button>
    </li>
  );
}

function ChipGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
}) {
  return (
    <fieldset>
      <legend className="text-[0.6875rem] font-medium tracking-[0.2em] text-muted-foreground uppercase">
        {label}
      </legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? undefined : option.value)}
              className={cn(
                "h-11 rounded-full border px-4 text-sm transition-colors",
                selected
                  ? "border-accent bg-accent font-semibold text-accent-foreground"
                  : "border-border text-foreground/85",
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function ProductImage({ product, eager }: { product: CatalogProduct; eager?: boolean }) {
  return (
    <div className="relative aspect-square overflow-hidden rounded-2xl bg-card">
      {product.imageUrl ? (
        <img
          src={product.imageUrl}
          alt=""
          width={600}
          height={600}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="size-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
        />
      ) : (
        <div className="grid size-full place-items-center font-display text-3xl font-bold text-foreground/15">
          a.
        </div>
      )}
      {product.marketplaceName ? (
        <span className="absolute top-2 left-2 rounded-full bg-background/85 px-2.5 py-1 text-[0.625rem] font-semibold tracking-[0.08em] text-foreground uppercase backdrop-blur-sm">
          {product.marketplaceName}
        </span>
      ) : null}
      {product.videoUrl ? (
        <span className="absolute right-2 bottom-2 grid size-7 place-items-center rounded-full bg-background/85 text-accent backdrop-blur-sm">
          <Play className="size-3 fill-current" aria-hidden />
          <span className="sr-only">Tem vídeo</span>
        </span>
      ) : null}
    </div>
  );
}

function Price({ product, large }: { product: CatalogProduct; large?: boolean }) {
  if (product.price === null) return null;
  const showPrevious = product.previousPrice !== null && product.previousPrice > product.price;
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-2", large ? "text-2xl" : "text-base")}>
      <span className="font-display font-bold text-primary">
        {formatPrice(product.price, product.currency)}
      </span>
      {showPrevious && product.previousPrice !== null ? (
        <span className="text-xs text-muted-foreground line-through">
          {formatPrice(product.previousPrice, product.currency)}
        </span>
      ) : null}
    </p>
  );
}

function ProductCard({
  product,
  eager,
  onView,
}: {
  product: CatalogProduct;
  eager: boolean;
  onView: () => void;
}) {
  const href = resolveProductLink(product.affiliateUrl);
  const body = (
    <>
      <ProductImage product={product} eager={eager} />
      <p className="mt-3 text-[0.625rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
        {[product.categoryName, KIND_LABELS[product.kind]].filter(Boolean).join(" · ")}
      </p>
      <h2 className="mt-1 line-clamp-2 text-sm leading-snug font-medium text-foreground">
        {product.name}
      </h2>
      <div className="mt-1.5">
        <Price product={product} />
      </div>
    </>
  );
  return (
    <article className="flex h-full flex-col">
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noopener sponsored nofollow"
          className="group block rounded-2xl outline-hidden focus-visible:ring-2 focus-visible:ring-accent"
        >
          {body}
          <span className="sr-only">Abrir oferta em nova aba</span>
        </a>
      ) : (
        <div className="group">{body}</div>
      )}
      <button
        type="button"
        onClick={onView}
        className="mt-auto flex h-11 items-center self-start text-xs font-medium text-accent underline-offset-4 hover:underline"
      >
        Ver detalhes
      </button>
    </article>
  );
}

function QuickView({ product }: { product: CatalogProduct }) {
  const href = resolveProductLink(product.affiliateUrl);
  const video = resolveProductLink(product.videoUrl);
  return (
    <>
      <div className="overflow-y-auto px-4 pt-2">
        <div className="mx-auto max-w-md">
          <ProductImage product={product} eager />
          <DrawerHeader className="px-0 text-left">
            <p className="text-[0.625rem] font-medium tracking-[0.14em] text-muted-foreground uppercase">
              {[product.categoryName, KIND_LABELS[product.kind], product.code]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <DrawerTitle className="font-display text-2xl leading-tight tracking-[-0.02em]">
              {product.name}
            </DrawerTitle>
            <DrawerDescription className={product.shortDescription ? "" : "sr-only"}>
              {product.shortDescription || "Detalhes do produto"}
            </DrawerDescription>
            <Price product={product} large />
          </DrawerHeader>
          {product.description ? (
            <p className="text-sm leading-relaxed whitespace-pre-line text-foreground/80">
              {product.description}
            </p>
          ) : null}
          {product.features.length ? (
            <ul className="mt-5 space-y-2 text-sm text-foreground/85">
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
              className="mt-5 inline-flex h-11 items-center gap-2 text-sm font-medium text-accent"
            >
              <Play className="size-3.5 fill-current" aria-hidden />
              Assistir ao vídeo
            </a>
          ) : null}
          <div className="h-4" />
        </div>
      </div>
      <div className="border-t border-border p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {href ? (
          <a
            href={href}
            target="_blank"
            rel="noopener sponsored nofollow"
            className="mx-auto flex h-14 max-w-md items-center justify-center gap-2 rounded-full bg-primary text-base font-semibold text-primary-foreground"
          >
            {product.marketplaceName ? `Ver oferta na ${product.marketplaceName}` : "Ver oferta"}
            <ArrowUpRight className="size-[1.125rem]" strokeWidth={2.25} aria-hidden />
          </a>
        ) : (
          <p className="text-center text-sm text-muted-foreground">Link em breve.</p>
        )}
      </div>
    </>
  );
}
