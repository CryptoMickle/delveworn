export const ANALYTICS_CONSENT_KEY = "delveworn_analytics_consent_v1";
export const ANALYTICS_CONSENT_VERSION = 1;
export const CONSENT_LIFETIME_MS = 180 * 24 * 60 * 60 * 1000;
const CHANGE_EVENT = "delveworn:analytics-consent";
export type AnalyticsChoice = "granted" | "denied";
// A failed withdrawal must still stop this tab immediately.
let deniedForThisTab = false;

export function parseAnalyticsConsent(raw: string | null, now = Date.now()): AnalyticsChoice | null {
  try {
    const record = JSON.parse(raw ?? "null");
    if (record?.version !== ANALYTICS_CONSENT_VERSION ||
      (record.choice !== "granted" && record.choice !== "denied") ||
      !Number.isFinite(record.savedAt) || record.savedAt > now ||
      now - record.savedAt >= CONSENT_LIFETIME_MS) return null;
    return record.choice;
  } catch { return null; }
}

export function getAnalyticsConsent(): AnalyticsChoice | null {
  if (typeof window === "undefined" || deniedForThisTab) return deniedForThisTab ? "denied" : null;
  try { return parseAnalyticsConsent(window.localStorage.getItem(ANALYTICS_CONSENT_KEY)); }
  catch { return null; }
}

export function hasAnalyticsConsent(): boolean {
  return getAnalyticsConsent() === "granted";
}

export function clearAnalyticsMarkers(): void {
  if (typeof window === "undefined") return;
  try {
    const storage = window.localStorage;
    const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));
    for (const key of keys) {
      if (key && (key === "__va_attribution" ||
        /^delveworn_weekly_(last_challenge|started|completed)_v[123](?::|$)/.test(key))) {
        storage.removeItem(key);
      }
    }
  } catch { /* Storage may be unavailable. Never touch saved games. */ }
}

export function saveAnalyticsConsent(choice: AnalyticsChoice): boolean {
  try {
    if (!hasAnalyticsConsent()) clearAnalyticsMarkers();
    window.localStorage.setItem(ANALYTICS_CONSENT_KEY, JSON.stringify({
      version: ANALYTICS_CONSENT_VERSION, choice, savedAt: Date.now(),
    }));
    deniedForThisTab = false;
    if (getAnalyticsConsent() !== choice) throw new Error("Choice was not saved");
    if (choice === "denied") clearAnalyticsMarkers();
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return true;
  } catch {
    deniedForThisTab = true;
    clearAnalyticsMarkers();
    window.dispatchEvent(new Event(CHANGE_EVENT));
    return false;
  }
}

export function subscribeAnalyticsConsent(onChange: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ANALYTICS_CONSENT_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  window.addEventListener("focus", onChange);
  // Refresh an open tab when its choice expires. Every send also checks expiry.
  const timer = window.setInterval(onChange, 60_000);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("focus", onChange);
    window.clearInterval(timer);
  };
}
