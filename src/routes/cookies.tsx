import { createFileRoute } from "@tanstack/react-router";
import { COOKIES } from "@/features/privacy/content";
import { LegalPage } from "@/features/privacy/legal-page";

const TITLE = "Política de Cookies — Achadou";
const DESCRIPTION = "O que a Achadou guarda no seu aparelho, para quê e como mudar a sua escolha.";

export const Route = createFileRoute("/cookies")({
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
  return <LegalPage title="Política de Cookies" sections={COOKIES} />;
}
