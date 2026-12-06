import { createFileRoute } from "@tanstack/react-router";
import { publicClient } from "@/lib/catalog.server";

const FILE_NAME = /^[a-f0-9-]{36}\.(webp|png|jpe?g)$/;

// Serves an uploaded image only while something public uses it: a published product or a
// visible universe or a published collection. Images of drafts stay private.
export const Route = createFileRoute("/api/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const name = params._splat ?? "";
        if (!FILE_NAME.test(name)) return new Response("Not found", { status: 404 });

        const path = `/api/media/${name}`;
        const client = publicClient();
        const [product, gallery, marketplace, collection] = await Promise.all([
          client.from("products").select("id").eq("image_url", path).limit(1),
          client.from("products").select("id").contains("gallery", [path]).limit(1),
          client.from("marketplaces").select("id").eq("image_url", path).limit(1),
          client.from("collections").select("id").eq("image_url", path).limit(1),
        ]);
        const used = [product, gallery, marketplace, collection].some((result) => result.data?.length);
        if (!used) {
          return new Response("Not found", { status: 404 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("product-media").download(name);
        if (error || !data) return new Response("Not found", { status: 404 });

        return new Response(data, {
          headers: {
            "Content-Type": data.type || "image/webp",
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
