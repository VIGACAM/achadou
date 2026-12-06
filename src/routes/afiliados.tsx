import { createFileRoute } from "@tanstack/react-router";
import { AFFILIATES } from "@/features/privacy/content";
import { LegalPage } from "@/features/privacy/legal-page";

const TITLE = "Links de afiliado — Achadou";
const DESCRIPTION = "Como funcionam os links de afiliado da Achadou e o que eles mudam para você.";

export const Route = createFileRoute("/afiliados")({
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
  return <LegalPage title="Links de afiliado" sections={AFFILIATES} />;
}
