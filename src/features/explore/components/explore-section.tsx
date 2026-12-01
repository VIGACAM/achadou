import { ClientOnly, useRouter } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, ArrowUpRight, Lock, Pause, Play, Search } from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import logoAsset from "@/assets/achadou-logo.webp.asset.json";
import { useReveal } from "@/hooks/use-reveal";
import { getDestinations, resolveDestinationLink, type Destination } from "../destinations";
import type { WarpCard } from "../warp/warp-carousel";

// The WebGL renderer is its own chunk, fetched only when the section approaches the screen.
const WarpCarousel = lazy(() =>
  import("../warp/warp-carousel").then((module) => ({ default: module.WarpCarousel })),
);

const AUTOPLAY_SECONDS = 5.5;
const LOCKED_LABEL = "Liberado em breve";
// Locked cards cast no light: the stage only glows for what can be opened.
const LOCKED_GLOW = "#0B0B0B";
const STAGE_COLOR = "#0B0B0B";
const CARD_FONT = '"Inter", system-ui, sans-serif';
const CAROUSEL_STYLE = { minHeight: 0, aspectRatio: "auto", height: "100%" } as const;

function toCard(destination: Destination): WarpCard {
  const locked = destination.status !== "available";
  return {
    id: destination.id,
    title: destination.name,
    mesh: destination.colors,
    glow: locked ? LOCKED_GLOW : destination.glow,
    locked,
    lockedLabel: LOCKED_LABEL,
    ...(destination.imageUrl ? { image: destination.imageUrl } : {}),
  };
}

/** Achadou Explore: the visitor turns the ring of universes and opens the one in front. */
export function ExploreSection() {
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const router = useRouter();
  useReveal(rootRef);

  const destinations = useMemo(() => getDestinations(), []);
  const cards = useMemo(() => destinations.map(toCard), [destinations]);
  const count = destinations.length;

  const [index, setIndex] = useState(0);
  const [near, setNear] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [nudge, setNudge] = useState(0);
  const [searchNotice, setSearchNotice] = useState(false);

  const active = destinations[count ? ((index % count) + count) % count : 0];
  const link = active ? resolveDestinationLink(active) : null;
  const locked = active ? active.status !== "available" : false;

  // Mount the renderer shortly before the stage scrolls into view.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (!("IntersectionObserver" in window)) {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setNear(true);
        observer.disconnect();
      },
      { rootMargin: "600px 0px" },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  // Decided after mount: the server cannot read the visitor's motion setting.
  useEffect(() => {
    setPlaying(count > 1 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, [count]);

  useEffect(() => {
    if (!searchNotice) return;
    const id = window.setTimeout(() => setSearchNotice(false), 2800);
    return () => window.clearTimeout(id);
  }, [searchNotice]);

  const stop = useCallback(() => setPlaying(false), []);
  const go = useCallback(
    (next: number) => {
      setPlaying(false);
      if (count) setIndex(((next % count) + count) % count);
    },
    [count],
  );

  // Tapping the front card does what the button below does: open it, or say why it cannot open yet.
  const openFront = useCallback(() => {
    if (ctaRef.current) ctaRef.current.click();
    else setNudge((value) => value + 1);
  }, []);

  const statusText = !active
    ? ""
    : locked
      ? LOCKED_LABEL
      : link
        ? "Disponível"
        : "Disponível · link em configuração";

  return (
    <section ref={rootRef} id="explore" className="explore" aria-labelledby="explore-title">
      <div className="mx-auto w-full max-w-3xl px-5 text-center lg:px-10">
        <p
          data-reveal
          className="flex items-center justify-center gap-2.5 text-[0.6875rem] font-medium tracking-[0.28em] text-foreground/70 uppercase"
        >
          <span className="explore__pulse" aria-hidden />
          Achadou <span className="text-primary">/</span> Explore
        </p>
        <h2
          id="explore-title"
          data-reveal
          className="mt-5 font-display text-[clamp(2rem,8.6vw,4rem)] leading-[1] font-bold tracking-[-0.04em] text-balance"
        >
          O que vamos <span className="text-primary">descobrir hoje?</span>
        </h2>
        <p data-reveal className="mt-4 text-base leading-relaxed text-muted-foreground">
          Diferentes universos. Um único lugar.
        </p>
      </div>

      {count === 0 ? (
        <p className="mx-auto mt-16 max-w-sm px-5 text-center text-sm text-muted-foreground">
          Os universos estão sendo preparados. Volte em breve.
        </p>
      ) : (
        <>
          <div ref={stageRef} className="explore__stage">
            <ClientOnly fallback={null}>
              {near ? (
                <Suspense fallback={null}>
                  <WarpCarousel
                    cards={cards}
                    index={index}
                    onIndexChange={setIndex}
                    autoplay={playing}
                    interval={AUTOPLAY_SECONDS}
                    step={1}
                    background={STAGE_COLOR}
                    font={CARD_FONT}
                    ariaLabel="Universos da Achadou. Use as setas do teclado para girar."
                    onInteract={stop}
                    onFrontClick={openFront}
                    className="explore__canvas"
                    style={CAROUSEL_STYLE}
                  />
                </Suspense>
              ) : null}
            </ClientOnly>
          </div>

          {active ? (
            <div className="explore__panel">
              <div aria-live="polite" aria-atomic="true">
                <p className="flex items-center justify-center gap-3 text-[0.6875rem] font-medium tracking-[0.2em] uppercase">
                  <span className="text-muted-foreground tabular-nums">
                    {String(destinations.indexOf(active) + 1).padStart(2, "0")} /{" "}
                    {String(count).padStart(2, "0")}
                  </span>
                  <span
                    className={
                      locked
                        ? "flex items-center gap-1.5 text-foreground/60"
                        : "flex items-center gap-1.5 text-accent"
                    }
                  >
                    {locked ? (
                      <Lock className="size-3" strokeWidth={2.25} aria-hidden />
                    ) : (
                      <span className="size-1.5 rounded-full bg-accent" aria-hidden />
                    )}
                    {statusText}
                  </span>
                </p>
                <h3 className="mt-3 font-display text-[clamp(1.75rem,7.4vw,2.5rem)] leading-none font-bold tracking-[-0.03em]">
                  {active.name}
                  {active.category ? (
                    <span className="font-medium text-primary"> {active.category}</span>
                  ) : null}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
                  {active.description}
                </p>
              </div>

              {link ? (
                <a
                  ref={ctaRef}
                  className="explore__cta"
                  href={link.href}
                  {...(link.external
                    ? { target: "_blank", rel: "noopener sponsored" }
                    : {
                        onClick: (event: React.MouseEvent) => {
                          event.preventDefault();
                          void router.navigate({ href: link.href });
                        },
                      })}
                >
                  {active.ctaLabel}
                  <ArrowUpRight className="size-[1.125rem]" strokeWidth={2.25} aria-hidden />
                </a>
              ) : (
                <button
                  key={`${active.id}-${nudge}`}
                  type="button"
                  className="explore__cta explore__cta--off"
                  data-nudged={nudge > 0 ? "" : undefined}
                  aria-disabled="true"
                  onClick={() => setNudge((value) => value + 1)}
                >
                  {locked ? <Lock className="size-4" strokeWidth={2.25} aria-hidden /> : null}
                  {locked ? LOCKED_LABEL : "Link em breve"}
                </button>
              )}

              <div className="explore__controls">
                <button
                  type="button"
                  className="explore__arrow"
                  aria-label="Universo anterior"
                  onClick={() => go(index - 1)}
                  disabled={count < 2}
                >
                  <ArrowLeft className="size-4" strokeWidth={2} aria-hidden />
                </button>
                <ul className="flex items-center">
                  {destinations.map((item, itemIndex) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        className="explore__dot"
                        aria-label={`Ir para ${item.name}`}
                        aria-current={item === active ? "true" : undefined}
                        data-locked={item.status !== "available" ? "" : undefined}
                        onClick={() => go(itemIndex)}
                      >
                        <span aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="explore__arrow"
                  aria-label="Próximo universo"
                  onClick={() => go(index + 1)}
                  disabled={count < 2}
                >
                  <ArrowRight className="size-4" strokeWidth={2} aria-hidden />
                </button>
                {count > 1 ? (
                  <button
                    type="button"
                    className="explore__arrow explore__arrow--quiet"
                    aria-label={playing ? "Pausar rotação" : "Retomar rotação"}
                    onClick={() => setPlaying((value) => !value)}
                  >
                    {playing ? (
                      <Pause className="size-3.5" strokeWidth={2} aria-hidden />
                    ) : (
                      <Play className="size-3.5" strokeWidth={2} aria-hidden />
                    )}
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
        </>
      )}

      <div className="mx-auto mt-16 w-full max-w-md px-5 lg:mt-20">
        <button type="button" className="explore__search" onClick={() => setSearchNotice(true)}>
          <Search className="size-[1.125rem] shrink-0" strokeWidth={2.25} aria-hidden />
          <span aria-live="polite">
            {searchNotice ? "Achadou Search chega em breve" : "Buscar em todos os universos"}
          </span>
        </button>
      </div>

      <footer className="mx-auto mt-24 flex w-full max-w-3xl flex-col items-center gap-6 px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-center lg:px-10">
        <img
          src={logoAsset.url}
          alt="Achadou"
          width={880}
          height={709}
          loading="lazy"
          decoding="async"
          className="h-auto w-36"
        />
        <p className="text-xs tracking-[0.04em] text-muted-foreground">
          © 2026 Achadou. O próximo grande achado está aqui.
        </p>
      </footer>
    </section>
  );
}
