import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Search } from "lucide-react";
import bgAsset from "@/assets/portal-bg.webp.asset.json";
import ringAsset from "@/assets/portal-ring.webp.asset.json";
import propsLeftAsset from "@/assets/props-left.webp.asset.json";
import propsRightAsset from "@/assets/props-right.webp.asset.json";
import { useSmoothScroll } from "@/components/smooth-scroll";
import { useParallaxLayers } from "../hooks/use-parallax-layers";
import { usePointerDepth } from "../hooks/use-pointer-depth";

const SEARCH_NOTICE_MS = 2800;

/**
 * Portal das Descobertas. Four independent depth layers (environment, portal,
 * typography, products) driven by the Osmo parallax timeline.
 */
export function PortalHero() {
  const rootRef = useRef<HTMLElement>(null);
  const { scrollToId } = useSmoothScroll();
  const [searchNotice, setSearchNotice] = useState(false);

  useParallaxLayers(rootRef);
  usePointerDepth(rootRef);

  useEffect(() => {
    if (!searchNotice) return;
    const timer = window.setTimeout(() => setSearchNotice(false), SEARCH_NOTICE_MS);
    return () => window.clearTimeout(timer);
  }, [searchNotice]);

  return (
    <section ref={rootRef} className="hero" aria-labelledby="hero-title">
      <div className="hero__visuals">
        <div data-parallax-layers className="hero__layers">
          {/* Layer 1 — cinematic environment */}
          <div data-parallax-layer="1" className="hero__layer" aria-hidden>
            <div className="hero__frame">
              <img
                src={bgAsset.url}
                alt=""
                width={1672}
                height={941}
                fetchPriority="high"
                decoding="async"
                className="hero__bg"
              />
            </div>
          </div>

          {/* Layer 2 — portal structure */}
          <div data-parallax-layer="2" className="hero__layer" aria-hidden>
            <div className="hero__frame">
              <div className="hero__portal">
                <div className="hero__portal-in">
                  <img
                    src={ringAsset.url}
                    alt=""
                    width={1280}
                    height={853}
                    decoding="async"
                    className="hero__ring"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Layer 3 — live typography */}
          <div data-parallax-layer="3" className="hero__layer-title">
            <div className="hero__copy">
              <p className="hero__eyebrow">Um universo de possibilidades</p>
              <h1 id="hero-title" className="hero__title">
                <span className="hero__line">
                  <span>O próximo</span>
                </span>{" "}
                <span className="hero__line">
                  <span>grande achado.</span>
                </span>{" "}
                <span className="hero__line hero__line--brand">
                  <span>Está aqui.</span>
                </span>
              </h1>
              <p className="hero__sub">Produtos. Conhecimento. Descobertas.</p>
            </div>

            <div className="hero__actions">
              <button
                type="button"
                className="hero__search"
                onClick={() => setSearchNotice(true)}
              >
                <Search className="size-[1.125rem] shrink-0 text-accent" strokeWidth={2.25} aria-hidden />
                <span className="hero__search-label" aria-live="polite">
                  {searchNotice ? "Achadou Search chega em breve" : "O que você quer encontrar?"}
                </span>
                <span className="hero__search-go" aria-hidden>
                  <ArrowUpRight className="size-4" strokeWidth={2.25} />
                </span>
              </button>
              <button
                type="button"
                className="hero__explore"
                onClick={() => scrollToId("explore")}
              >
                Explorar universos
                <ArrowDown className="hero__explore-icon size-4" strokeWidth={2} aria-hidden />
              </button>
            </div>
          </div>

          {/* Layer 4 — products in the foreground */}
          <div data-parallax-layer="4" className="hero__layer" aria-hidden>
            <div className="hero__frame">
              <div className="hero__prop hero__prop--left">
                <img
                  src={propsLeftAsset.url}
                  alt=""
                  width={470}
                  height={930}
                  decoding="async"
                />
              </div>
              <div className="hero__prop hero__prop--right">
                <img
                  src={propsRightAsset.url}
                  alt=""
                  width={712}
                  height={901}
                  decoding="async"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="hero__fade" aria-hidden />
      </div>
    </section>
  );
}
