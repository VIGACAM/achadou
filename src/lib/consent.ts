/** The visitor's choice about optional (statistics) storage. Kept only on their device. */
export interface Consent {
  version: number;
  stats: boolean;
  at: string;
}

export const CONSENT_VERSION = 1;
const KEY = "achadou-consent";
export const CONSENT_CHANGED = "achadou-consent-changed";
export const CONSENT_OPEN = "achadou-consent-open";
export const SESSION_KEY = "achadou-session";

export function readConsent(): Consent | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = JSON.parse(window.localStorage.getItem(KEY) ?? "null") as Partial<Consent> | null;
    if (!stored || stored.version !== CONSENT_VERSION || typeof stored.stats !== "boolean") return null;
    return { version: CONSENT_VERSION, stats: stored.stats, at: String(stored.at ?? "") };
  } catch {
    return null;
  }
}

export function saveConsent(stats: boolean) {
  try {
    const value: Consent = { version: CONSENT_VERSION, stats, at: new Date().toISOString() };
    window.localStorage.setItem(KEY, JSON.stringify(value));
    // Refusing or revoking also forgets the visit identifier right away.
    if (!stats) window.sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Storage blocked (private mode): the choice lasts for this page only.
  }
  window.dispatchEvent(new Event(CONSENT_CHANGED));
}

export const statsAllowed = () => readConsent()?.stats === true;
export const openConsent = () => window.dispatchEvent(new Event(CONSENT_OPEN));
