import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowDown, Search } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useSmoothScroll } from "@/components/smooth-scroll";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const { scrollToId } = useSmoothScroll();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "site-header fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-500",
        scrolled ? "border-border bg-background/80 backdrop-blur-md" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-15 max-w-[90rem] items-center justify-between px-5 lg:h-18 lg:px-10">
        <a href="/" aria-label="Achadou — início" className="rounded-md outline-hidden focus-visible:ring-2 focus-visible:ring-accent">
          <Logo />
        </a>
        <div className="flex items-center gap-1">
          <Link
            to="/explorar"
            aria-label="Buscar produtos"
            className="grid size-11 place-items-center rounded-full text-accent outline-hidden transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Search className="size-[1.125rem]" strokeWidth={2.25} aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => scrollToId("explore")}
            className="group inline-flex h-11 items-center gap-2 rounded-full pr-1 pl-3 text-[0.6875rem] font-medium tracking-[0.22em] text-foreground/80 uppercase outline-hidden transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-accent"
          >
            Explorar
            <span className="grid size-7 place-items-center rounded-full border border-foreground/15 text-accent transition-colors group-hover:border-accent/60">
              <ArrowDown className="size-3.5" strokeWidth={2} aria-hidden />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
