import { createFileRoute } from "@tanstack/react-router";
import { PRIVACY } from "@/features/privacy/content";
import { LegalPage } from "@/features/privacy/legal-page";

const TITLE = "Política de Privacidade — Achadou";
const DESCRIPTION = "Quais dados a Achadou trata, por quê, por quanto tempo e como exercer os seus direitos.";

export const Route = createFileRoute("/privacidade")({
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
  return <LegalPage title="Política de Privacidade" sections={PRIVACY} />;
}
