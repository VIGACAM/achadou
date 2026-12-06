/** Preview addresses are shown inside the Lovable editor, so they must stay embeddable. */
export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (host === "localhost" || host === "127.0.0.1") return true;
  if (host.endsWith(".lovableproject.com") || host.endsWith(".lovableproject-dev.com")) return true;
  const suffix = [".lovable.app", ".gpt-eng.com", ".gptengineer.run"].find((item) => host.endsWith(item));
  if (!suffix) return false;
  const first = host.split(".")[0] ?? "";
  return (
    /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(first) ||
    /^live--[0-9a-f-]{36}(?:-thr_[a-z0-9]+)?$/.test(first) ||
    /^project--[0-9a-f-]{36}-dev$/.test(first)
  );
}

/** The full policy, sent in report-only mode until it has run on the published site without violations. */
export const CONTENT_POLICY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' https:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://*.lovable.app https://*.lovable.dev",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const PRIVATE_PATHS = /^\/(admin|auth)(\/|$)/;

/** The headers every response carries. Existing values set by a route are kept. */
export function securityHeaders(url: URL): Record<string, string> {
  const headers: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
    "Content-Security-Policy-Report-Only": CONTENT_POLICY,
  };
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  if (!local) headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains";
  if (!isPreviewHost(url.hostname)) {
    // Enforced: nobody else may put the site inside a frame.
    headers["Content-Security-Policy"] = "frame-ancestors 'self'; object-src 'none'; base-uri 'self'";
    headers["X-Frame-Options"] = "SAMEORIGIN";
  }
  if (PRIVATE_PATHS.test(url.pathname)) headers["Cache-Control"] = "no-store";
  return headers;
}

export function withSecurityHeaders(request: Request, response: Response): Response {
  const wanted = securityHeaders(new URL(request.url));
  let target = response;
  try {
    target.headers.set("X-Content-Type-Options", "nosniff");
  } catch {
    target = new Response(response.body, response);
  }
  for (const [name, value] of Object.entries(wanted)) {
    if (name === "Cache-Control" || !target.headers.has(name)) target.headers.set(name, value);
  }
  return target;
}
