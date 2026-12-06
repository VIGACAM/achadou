import { createFileRoute } from "@tanstack/react-router";
import { TERMS } from "@/features/privacy/content";
import { LegalPage } from "@/features/privacy/legal-page";

const TITLE = "Termos de Uso — Achadou";
const DESCRIPTION = "As regras de uso da vitrine Achadou e o papel das lojas de destino.";

export const Route = createFileRoute("/termos")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return <LegalPage title="Termos de Uso" sections={TERMS} />;
}
