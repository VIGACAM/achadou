import { useRef } from "react";
import logoAsset from "@/assets/achadou-logo.webp.asset.json";
import { useReveal } from "@/hooks/use-reveal";

const UNIVERSES = ["Produtos físicos", "Produtos digitais", "Cursos", "Ofertas", "Marketplaces"];

/**
 * Landing point for "Explorar universos". Names the universes only; the
 * interactive Explore experience belongs to a later phase.
 */
export function ExploreTeaser() {
  const rootRef = useRef<HTMLElement>(null);
  useReveal(rootRef);

  return (
    <section ref={rootRef} id="explore" className="explore" aria-labelledby="explore-title">
      <div className="mx-auto w-full max-w-3xl px-5 lg:px-10">
        <p
          data-reveal
          className="flex items-center gap-2.5 text-[0.6875rem] font-medium tracking-[0.28em] text-foreground/70 uppercase"
        >
          <span className="explore__pulse" aria-hidden />
          Achadou Explore
        </p>
        <h2
          id="explore-title"
          data-reveal
          className="mt-5 font-display text-[clamp(2.25rem,9.5vw,4.5rem)] leading-[0.98] font-bold tracking-[-0.04em] text-balance"
        >
          Cinco universos. <span className="text-primary">Um só portal.</span>
        </h2>
        <p data-reveal className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
          Cada universo será uma porta de entrada para o que você procura. A travessia está sendo
          preparada.
        </p>

        <ol className="mt-12 lg:mt-16">
          {UNIVERSES.map((name, index) => (
            <li
              key={name}
              data-reveal
              style={{ transitionDelay: `${index * 70}ms` }}
              className="explore__row"
            >
              <span className="w-8 shrink-0 text-xs font-medium tracking-[0.12em] text-accent tabular-nums">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="min-w-0 font-display text-[clamp(1.5rem,6.4vw,2.5rem)] leading-none font-medium tracking-[-0.03em]">
                {name}
              </span>
            </li>
          ))}
        </ol>

        <p data-reveal className="mt-8 text-sm text-muted-foreground">
          Em construção. Os universos abrem na próxima fase.
        </p>
      </div>

      <footer className="mx-auto mt-28 flex w-full max-w-3xl flex-col items-center gap-6 px-5 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-center lg:px-10">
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
