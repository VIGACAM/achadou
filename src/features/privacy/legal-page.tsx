import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/brand/logo";
import { SiteFooter } from "@/components/site-footer";
import { UPDATED, type LegalSection } from "./content";

export function LegalPage({ title, sections }: { title: string; sections: LegalSection[] }) {
  return (
    <div className="flex min-h-svh flex-col bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-15 max-w-3xl items-center justify-between px-5">
          <Link to="/" aria-label="Achadou — início" className="rounded-md">
            <Logo />
          </Link>
          <Link to="/explorar" className="inline-flex h-11 items-center text-sm font-medium text-accent">
            Vitrine
          </Link>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-10 pb-16">
        <h1 className="font-display text-[clamp(1.875rem,8vw,3rem)] leading-[1.05] font-bold tracking-[-0.04em]">
          {title}
        </h1>
        <p className="mt-3 text-xs tracking-[0.14em] text-muted-foreground uppercase">
          Atualizado em {UPDATED}
        </p>
        {sections.map((section) => (
          <section key={section.title} className="mt-9">
            <h2 className="font-display text-xl font-bold tracking-[-0.02em]">{section.title}</h2>
            {section.body.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-sm leading-relaxed text-foreground/80">
                {paragraph}
              </p>
            ))}
          </section>
        ))}
      </main>
      <SiteFooter />
    </div>
  );
}
