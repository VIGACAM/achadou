import { createFileRoute } from "@tanstack/react-router";
import { fetchSitemapEntries } from "@/lib/catalog.server";
import { requestOrigin } from "@/lib/shield.server";

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Lists only what the public policies let an anonymous reader see.
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const origin = requestOrigin(request);
        const { products, collections } = await fetchSitemapEntries();
        const entries = [
          ...["/", "/explorar", "/privacidade", "/cookies", "/termos", "/afiliados"].map((path) => ({
            path,
            updated: null as string | null,
          })),
          ...products.map((item) => ({ path: `/produto/${item.slug}`, updated: item.updated_at })),
          ...collections.map((item) => ({ path: `/colecao/${item.slug}`, updated: item.updated_at })),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    (entry) =>
      `  <url><loc>${escape(origin + entry.path)}</loc>${
        entry.updated ? `<lastmod>${entry.updated.slice(0, 10)}</lastmod>` : ""
      }</url>`,
  )
  .join("\n")}
</urlset>`;
        return new Response(xml, {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=600" },
        });
      },
    },
  },
});
