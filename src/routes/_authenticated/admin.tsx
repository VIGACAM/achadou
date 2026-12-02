import { createFileRoute } from "@tanstack/react-router";
import { AdminPanel } from "@/features/admin/admin-panel";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Painel — Achadou" },
      { name: "description", content: "Painel de administração da Achadou." },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:title", content: "Painel — Achadou" },
      { property: "og:description", content: "Painel de administração da Achadou." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPanel,
});
