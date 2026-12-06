import { getRequest } from "@tanstack/react-start/server";

/**
 * A one-day pseudonym for the caller. The address itself is never stored: it is hashed with a
 * server secret and the date, so it cannot be turned back into an address or followed across days.
 */
export async function visitorKey(request: Request): Promise<string> {
  // The edge sets cf-connecting-ip itself; the other headers are only a fallback for local runs.
  const address =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-real-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "local";
  const day = new Date().toISOString().slice(0, 10);
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${day}|${address}`));
  return Array.from(new Uint8Array(digest).slice(0, 10), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Counts one use of `scope` by this caller. False means the limit for the window was passed. */
export async function allowRequest(
  scope: string,
  limit: number,
  windowSeconds: number,
  request: Request = getRequest(),
): Promise<boolean> {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("rate_limit_hit", {
      _bucket: `${scope}:${await visitorKey(request)}`,
      _limit: limit,
      _window_seconds: windowSeconds,
    });
    if (error) {
      console.error("rate limit check failed", error.message);
      return true;
    }
    return data !== false;
  } catch (error) {
    // The counter is a guard, not a dependency: if it is down, visitors still get served.
    console.error("rate limit check failed", error);
    return true;
  }
}

export async function logSecurityEvent(kind: "rate_limited" | "event_rejected", detail: string) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("security_events").insert({ kind, detail: detail.slice(0, 120) });
  } catch (error) {
    console.error("security event not recorded", error);
  }
}

/** The public address of this request, for share previews and the sitemap. */
export function requestOrigin(request: Request = getRequest()): string {
  const url = new URL(request.url);
  const sandboxHost = url.hostname === "localhost" ? request.headers.get("x-forwarded-host") : null;
  return sandboxHost ? `https://${sandboxHost}` : url.origin;
}
