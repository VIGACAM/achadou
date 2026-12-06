import type { EventName } from "./analytics-rules";
import { CONSENT_CHANGED, SESSION_KEY, statsAllowed } from "./consent";

interface Session {
  id: string;
  referrer: string;
  utm: { source?: string; medium?: string; campaign?: string };
}

interface Pending {
  id: string;
  name: EventName;
  path: string;
  productId?: string;
  marketplace?: string;
  query?: string;
  results?: number;
  detail?: string;
}

let queue: Pending[] = [];
let timer: number | undefined;
let listening = false;

function session(): Session | null {
  try {
    const stored = window.sessionStorage.getItem(SESSION_KEY);
    if (stored) return JSON.parse(stored) as Session;
    const params = new URLSearchParams(window.location.search);
    const utm: Session["utm"] = {};
    const source = params.get("utm_source");
    const medium = params.get("utm_medium");
    const campaign = params.get("utm_campaign");
    if (source) utm.source = source.slice(0, 80);
    if (medium) utm.medium = medium.slice(0, 80);
    if (campaign) utm.campaign = campaign.slice(0, 80);
    const created: Session = {
      id: crypto.randomUUID(),
      referrer: document.referrer.slice(0, 300),
      utm,
    };
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(created));
    return created;
  } catch {
    return null;
  }
}

function flush() {
  window.clearTimeout(timer);
  timer = undefined;
  if (!queue.length || !statsAllowed()) {
    queue = [];
    return;
  }
  const current = session();
  if (!current) return;
  const events = queue.splice(0, 25);
  void fetch("/api/events", {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ session: current.id, referrer: current.referrer, utm: current.utm, events }),
  }).catch(() => undefined);
  if (queue.length) timer = window.setTimeout(flush, 500);
}

/**
 * Records something a visitor did, only after they accepted statistics. Nothing is sent, stored
 * or queued otherwise.
 */
export function track(name: EventName, data: Omit<Pending, "id" | "name" | "path"> = {}) {
  if (typeof window === "undefined" || !statsAllowed()) return;
  if (!listening) {
    listening = true;
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
    window.addEventListener(CONSENT_CHANGED, () => {
      if (!statsAllowed()) queue = [];
    });
  }
  queue.push({ id: crypto.randomUUID(), name, path: window.location.pathname.slice(0, 200), ...data });
  if (queue.length >= 10) flush();
  else timer ??= window.setTimeout(flush, 1500);
}
