/** Rules shared by the browser, the events endpoint and the panel. No secrets, no I/O. */
export const EVENT_NAMES = [
  "page_view",
  "hero_view",
  "hero_cta_click",
  "explore_view",
  "marketplace_click",
  "search_query",
  "search_no_results",
  "search_result_click",
  "filter_applied",
  "product_view",
  "product_click",
  "product_share",
  "video_play",
  "recommendation_view",
  "recommendation_click",
  "outbound_click",
] as const;
export type EventName = (typeof EVENT_NAMES)[number];

export type TrafficSource = "instagram" | "tiktok" | "whatsapp" | "google" | "outros" | "desconhecido";

/**
 * What is kept of a search: lower-cased words only. E-mails, links and long digit runs
 * (phones, documents, cards) are dropped before anything is stored.
 */
export function redactQuery(text: string): string | null {
  const value = text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, " ")
    .replace(/\d[\d.\-\s/()]{6,}\d/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
  return value || null;
}

const KNOWN: [RegExp, TrafficSource][] = [
  [/instagram/, "instagram"],
  [/tiktok|musical_ly|bytedance/, "tiktok"],
  [/whatsapp|(^|\.)wa\.me$/, "whatsapp"],
  [/(^|\.)google\./, "google"],
];

/** Where a visit came from. With no evidence at all the answer is "desconhecido", never a guess. */
export function classifySource(input: {
  utmSource: string | null;
  referrerHost: string | null;
  userAgent: string | null;
}): TrafficSource {
  const signals = [input.utmSource, input.referrerHost].map((item) => item?.toLowerCase() ?? "");
  for (const signal of signals) {
    if (!signal) continue;
    for (const [pattern, source] of KNOWN) if (pattern.test(signal)) return source;
  }
  // In-app browsers often hide the referrer but name themselves.
  const agent = input.userAgent?.toLowerCase() ?? "";
  if (/instagram/.test(agent)) return "instagram";
  if (/tiktok|musical_ly|bytedancewebview/.test(agent)) return "tiktok";
  if (input.referrerHost || input.utmSource) return "outros";
  return "desconhecido";
}

export function deviceFromUserAgent(agent: string | null): "mobile" | "tablet" | "desktop" | "unknown" {
  if (!agent) return "unknown";
  const value = agent.toLowerCase();
  if (/ipad|tablet/.test(value) || (/android/.test(value) && !/mobi/.test(value))) return "tablet";
  if (/mobi|iphone|android/.test(value)) return "mobile";
  return "desktop";
}

/** A spreadsheet cell that can never run as a formula. */
export function csvCell(value: string | number | null | undefined): string {
  let text = value === null || value === undefined ? "" : String(value);
  if (typeof value !== "number" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

export function toCsv(header: string[], rows: (string | number | null)[][]): string {
  return [header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n");
}

export type PeriodPreset = "today" | "yesterday" | "7d" | "30d" | "month" | "last_month";
const DAY = 86_400_000;
/** America/Sao_Paulo has been UTC-3 all year since 2019. */
const OFFSET = 3 * 3_600_000;

/** Start (inclusive) and end (exclusive) of a report period, counted in São Paulo days. */
export function periodRange(preset: PeriodPreset, now: Date = new Date()): { from: string; to: string } {
  const local = new Date(now.getTime() - OFFSET);
  const year = local.getUTCFullYear();
  const month = local.getUTCMonth();
  const today = Date.UTC(year, month, local.getUTCDate()) + OFFSET;
  const range = (from: number, to: number) => ({
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
  });
  switch (preset) {
    case "today":
      return range(today, today + DAY);
    case "yesterday":
      return range(today - DAY, today);
    case "7d":
      return range(today - 6 * DAY, today + DAY);
    case "30d":
      return range(today - 29 * DAY, today + DAY);
    case "month":
      return range(Date.UTC(year, month, 1) + OFFSET, today + DAY);
    case "last_month":
      return range(Date.UTC(year, month - 1, 1) + OFFSET, Date.UTC(year, month, 1) + OFFSET);
  }
}

/** A custom period from two "YYYY-MM-DD" days, both included. Null when the days are not valid. */
export function customRange(fromDay: string, toDay: string): { from: string; to: string } | null {
  const parse = (day: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
    if (!match) return null;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) + OFFSET;
  };
  const from = parse(fromDay);
  const to = parse(toDay);
  if (from === null || to === null || to < from) return null;
  return { from: new Date(from).toISOString(), to: new Date(to + DAY).toISOString() };
}
