import { useEffect, type RefObject } from "react";
import gsap from "gsap";

/**
 * Desktop only: eases --px / --py (-1..1) on the element as the pointer moves,
 * so layers can shift a few pixels for depth. Touch devices never run it.
 */
export function usePointerDepth(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const mm = gsap.matchMedia();

    mm.add(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const state = { x: 0, y: 0 };
        const apply = () => {
          root.style.setProperty("--px", state.x.toFixed(4));
          root.style.setProperty("--py", state.y.toFixed(4));
        };
        const onMove = (event: PointerEvent) => {
          const rect = root.getBoundingClientRect();
          gsap.to(state, {
            x: ((event.clientX - rect.left) / rect.width) * 2 - 1,
            y: ((event.clientY - rect.top) / Math.max(window.innerHeight, 1)) * 2 - 1,
            duration: 0.9,
            ease: "power3.out",
            overwrite: true,
            onUpdate: apply,
          });
        };
        root.addEventListener("pointermove", onMove, { passive: true });

        return () => {
          root.removeEventListener("pointermove", onMove);
          gsap.killTweensOf(state);
          root.style.removeProperty("--px");
          root.style.removeProperty("--py");
        };
      },
    );

    return () => mm.revert();
  }, [rootRef]);
}
