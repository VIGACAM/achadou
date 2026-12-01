import { createFileRoute } from "@tanstack/react-router";
import { SmoothScrollProvider } from "@/components/smooth-scroll";
import { PortalHero } from "@/features/experience/components/portal-hero";
import { SiteHeader } from "@/features/experience/components/site-header";
import { ExploreSection } from "@/features/explore/components/explore-section";

const TITLE = "Achadou — O próximo grande achado está aqui";
const DESCRIPTION =
  "Um universo de possibilidades: produtos, conhecimento e descobertas reunidos em um só portal.";

// No og:image here: hosting injects the project's social preview at serve time.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExperiencePage,
});

function ExperiencePage() {
  return (
    <SmoothScrollProvider>
      <SiteHeader />
      <main>
        <PortalHero />
        <ExploreSection />
      </main>
    </SmoothScrollProvider>
  );
}
