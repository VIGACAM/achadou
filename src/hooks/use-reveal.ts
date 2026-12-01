import { useEffect, type RefObject } from "react";

/**
 * Marks [data-reveal] descendants with data-in as they enter the viewport.
 * Hidden states apply only after data-reveal-ready is set, so content stays
 * visible without JavaScript.
 */
export function useReveal(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-reveal]"));
    root.setAttribute("data-reveal-ready", "");

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.setAttribute("data-in", "");
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.1 },
    );
    items.forEach((item) => observer.observe(item));

    return () => {
      observer.disconnect();
      root.removeAttribute("data-reveal-ready");
    };
  }, [rootRef]);
}
