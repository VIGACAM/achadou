import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  EVENT_NAMES,
  classifySource,
  deviceFromUserAgent,
  redactQuery,
} from "@/lib/analytics-rules";
import { publicClient } from "@/lib/catalog.server";
import { allowRequest, logSecurityEvent } from "@/lib/shield.server";

const eventSchema = z.object({
  id: z.string().uuid(),
  name: z.enum(EVENT_NAMES),
  path: z.string().max(200),
  productId: z.string().uuid().optional(),
  marketplace: z.string().max(80).optional(),
  query: z.string().max(200).optional(),
  results: z.number().int().min(0).max(100_000).optional(),
  detail: z.string().max(80).optional(),
});
const bodySchema = z.object({
  session: z.string().uuid(),
  referrer: z.string().max(300).optional(),
  utm: z
    .object({
      source: z.string().max(80).optional(),
      medium: z.string().max(80).optional(),
      campaign: z.string().max(80).optional(),
    })
    .optional(),
  events: z.array(eventSchema).min(1).max(25),
});

const reply = (status: number) => new Response(null, { status, headers: { "Cache-Control": "no-store" } });

// Usage events from visitors who accepted statistics. Everything the browser sends is treated as
// a claim: it is validated, trimmed, stamped with the server's clock and never counted as a sale.
export const Route = createFileRoute("/api/events")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // A JSON content type cannot be sent by another site without a preflight, which is not granted.
        if (!request.headers.get("content-type")?.includes("application/json")) return reply(415);
        if (!(await allowRequest("events", 60, 60, request))) return reply(429);

        const raw = await request.text();
        if (raw.length > 20_000) return reply(413);
        let parsed;
        try {
          parsed = bodySchema.safeParse(JSON.parse(raw));
        } catch {
          parsed = null;
        }
        if (!parsed?.success) {
          await logSecurityEvent("event_rejected", "formato");
          return reply(400);
        }
        const body = parsed.data;

        let referrerHost: string | null = null;
        try {
          const host = body.referrer ? new URL(body.referrer).hostname : null;
          referrerHost = host && host !== new URL(request.url).hostname ? host : null;
        } catch {
          referrerHost = null;
        }
        const agent = request.headers.get("user-agent");
        const utmSource = body.utm?.source ?? null;
        const source = classifySource({ utmSource, referrerHost, userAgent: agent });
        const device = deviceFromUserAgent(agent);

        // Only products that are really published may be referenced.
        const ids = [...new Set(body.events.flatMap((event) => (event.productId ? [event.productId] : [])))];
        const known = new Set<string>();
        if (ids.length) {
          const { data } = await publicClient().from("products").select("id").in("id", ids);
          for (const row of data ?? []) known.add(row.id);
        }

        const rows = body.events.map((event) => ({
          id: event.id,
          name: event.name,
          session_id: body.session,
          path: (event.path.split(/[?#]/)[0] ?? "").slice(0, 200),
          product_id: event.productId && known.has(event.productId) ? event.productId : null,
          marketplace: event.marketplace?.trim().slice(0, 80) || null,
          query: event.query ? redactQuery(event.query) : null,
          results: event.results ?? null,
          source,
          utm_source: utmSource,
          utm_medium: body.utm?.medium ?? null,
          utm_campaign: body.utm?.campaign ?? null,
          device,
          detail: event.detail?.slice(0, 80) ?? null,
        }));

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        // The id comes from the browser, so a repeated delivery is stored once.
        const { error } = await supabaseAdmin
          .from("analytics_events")
          .upsert(rows, { onConflict: "id", ignoreDuplicates: true });
        if (error) {
          console.error("events not stored", error.message);
          return reply(500);
        }
        // Retention: events older than 13 months are removed as new ones arrive.
        if (rows.length && rows[0]?.id.endsWith("0")) {
          const limit = new Date(Date.now() - 400 * 86_400_000).toISOString();
          await supabaseAdmin.from("analytics_events").delete().lt("at", limit);
        }
        return reply(204);
      },
    },
  },
});
