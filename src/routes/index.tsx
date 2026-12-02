import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { RouteError, RouteNotFound } from "@/components/route-states";
import { SmoothScrollProvider } from "@/components/smooth-scroll";
import { PortalHero } from "@/features/experience/components/portal-hero";
import { SiteHeader } from "@/features/experience/components/site-header";
import { ExploreSection } from "@/features/explore/components/explore-section";
import { toDestination } from "@/features/explore/destinations";
import { destinationsQuery } from "@/features/search/queries";

const TITLE = "Achadou — O próximo grande achado está aqui";
const DESCRIPTION =
  "Um universo de possibilidades: produtos, conhecimento e descobertas reunidos em um só portal.";

// No og:image here: hosting injects the project's social preview at serve time.
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(destinationsQuery),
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
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function ExperiencePage() {
  const { data: records } = useSuspenseQuery(destinationsQuery);
  // If the stored universes cannot be read, the ring falls back to its built-in list.
  const source = useMemo(
    () => (records.length ? records.map(toDestination) : undefined),
    [records],
  );

  return (
    <SmoothScrollProvider>
      <SiteHeader />
      <main>
        <PortalHero />
        {source ? <ExploreSection source={source} /> : <ExploreSection />}
      </main>
    </SmoothScrollProvider>
  );
}
