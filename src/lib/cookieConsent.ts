import { ENABLE_COOKIE_CONSENT } from "./featureFlags";

export const COOKIE_CONSENT_KEY = "solarvy_cookie_consent";
export const COOKIE_CONSENT_VERSION = 2;
export const COOKIE_CONSENT_CHANGED_EVENT = "cookie-consent-changed";
export const COOKIE_CONSENT_OPEN_EVENT = "cookie-consent-open";

export type CookieConsent = {
  version: number;
  necessary: true;
  analytics: boolean;
  advertising: boolean;
  updatedAt: string;
};

type CookieConsentPrefs = {
  analytics: boolean;
  advertising: boolean;
};

function isV2Consent(value: unknown): value is CookieConsent {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    v.version === COOKIE_CONSENT_VERSION &&
    v.necessary === true &&
    typeof v.analytics === "boolean" &&
    typeof v.advertising === "boolean" &&
    typeof v.updatedAt === "string"
  );
}

/** Migrate stored v1 `{ analytics }` → v2 with `advertising = analytics`. */
function migrateFromV1(value: unknown): CookieConsent | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  if (
    v.version !== 1 ||
    v.necessary !== true ||
    typeof v.analytics !== "boolean" ||
    typeof v.updatedAt !== "string"
  ) {
    return null;
  }
  return {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: v.analytics,
    advertising: v.analytics,
    updatedAt: v.updatedAt,
  };
}

function persistConsent(consent: CookieConsent) {
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent));
  } catch {
    // ignore quota / private mode
  }
}

export function getCookieConsent(): CookieConsent | null {
  try {
    const raw = localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isV2Consent(parsed)) return parsed;

    const migrated = migrateFromV1(parsed);
    if (migrated) {
      persistConsent(migrated);
      return migrated;
    }
    return null;
  } catch {
    return null;
  }
}

export function hasCookieDecision(): boolean {
  return getCookieConsent() !== null;
}

export function hasAnalyticsConsent(): boolean {
  if (!ENABLE_COOKIE_CONSENT) return true;
  return getCookieConsent()?.analytics === true;
}

export function hasAdvertisingConsent(): boolean {
  if (!ENABLE_COOKIE_CONSENT) return true;
  return getCookieConsent()?.advertising === true;
}

/** True when GTM may load (analytics or advertising granted). */
export function hasNonEssentialConsent(): boolean {
  if (!ENABLE_COOKIE_CONSENT) return true;
  const consent = getCookieConsent();
  return consent?.analytics === true || consent?.advertising === true;
}

function dispatchConsentChanged(consent: CookieConsent) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(COOKIE_CONSENT_CHANGED_EVENT, { detail: consent }),
  );
}

export function setCookieConsent(prefs: CookieConsentPrefs): CookieConsent {
  const consent: CookieConsent = {
    version: COOKIE_CONSENT_VERSION,
    necessary: true,
    analytics: prefs.analytics,
    advertising: prefs.advertising,
    updatedAt: new Date().toISOString(),
  };
  persistConsent(consent);
  dispatchConsentChanged(consent);
  return consent;
}

export function acceptAllCookies(): CookieConsent {
  return setCookieConsent({ analytics: true, advertising: true });
}

export function rejectNonEssentialCookies(): CookieConsent {
  return setCookieConsent({ analytics: false, advertising: false });
}

export function openCookiePreferences() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_OPEN_EVENT));
}

export function onCookieConsentChanged(
  listener: (consent: CookieConsent) => void,
): () => void {
  if (typeof window === "undefined") return () => {};
  const handler = (event: Event) => {
    const detail = (event as CustomEvent<CookieConsent>).detail;
    if (detail) listener(detail);
  };
  window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, handler);
  return () => window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, handler);
}

export function onCookiePreferencesOpen(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(COOKIE_CONSENT_OPEN_EVENT, listener);
  return () => window.removeEventListener(COOKIE_CONSENT_OPEN_EVENT, listener);
}
