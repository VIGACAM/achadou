import { useEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

/** Depth of each layer, from the far background (1) to the foreground (4). */
export const PARALLAX_LAYERS = [
  { layer: "1", yPercent: 70 },
  { layer: "2", yPercent: 55 },
  { layer: "3", yPercent: 40 },
  { layer: "4", yPercent: 10 },
] as const;

/**
 * Osmo "parallax-scrolling" timeline: one scrubbed timeline moves every
 * [data-parallax-layer] inside [data-parallax-layers] at its own depth.
 * Reverts only its own timeline and ScrollTrigger on unmount.
 */
export function useParallaxLayers(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const trigger = root.querySelector<HTMLElement>("[data-parallax-layers]");
    if (!trigger) return;

    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger,
          start: "0% 0%",
          end: "100% 0%",
          scrub: 0,
        },
      });

      PARALLAX_LAYERS.forEach((item, idx) => {
        tl.to(
          trigger.querySelectorAll(`[data-parallax-layer="${item.layer}"]`),
          { yPercent: item.yPercent, ease: "none", force3D: true },
          idx === 0 ? undefined : "<",
        );
      });

      return () => {
        tl.scrollTrigger?.kill();
        tl.kill();
      };
    });

    return () => mm.revert();
  }, [rootRef]);
}
