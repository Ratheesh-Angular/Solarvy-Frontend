import type { CookieConsent } from "./cookieConsent";

type ConsentState = "granted" | "denied";

type GtagConsentParams = {
  ad_storage: ConsentState;
  ad_user_data: ConsentState;
  ad_personalization: ConsentState;
  analytics_storage: ConsentState;
  wait_for_update?: number;
};

type GtagFn = (
  command: "consent",
  action: "default" | "update",
  params: GtagConsentParams,
) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
  }
}

function ensureGtag(): GtagFn {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== "function") {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    } as GtagFn;
  }
  return window.gtag;
}

const DENIED: ConsentState = "denied";
const GRANTED: ConsentState = "granted";

/** Google Consent Mode v2 defaults — call before any tags. */
export function applyConsentDefault() {
  if (typeof window === "undefined") return;
  const gtag = ensureGtag();
  gtag("consent", "default", {
    ad_storage: DENIED,
    ad_user_data: DENIED,
    ad_personalization: DENIED,
    analytics_storage: DENIED,
    wait_for_update: 500,
  });
}

/** Map SolarVy prefs to Consent Mode v2 update. */
export function applyConsentUpdate(
  consent: Pick<CookieConsent, "analytics" | "advertising">,
) {
  if (typeof window === "undefined") return;
  const gtag = ensureGtag();
  const ads: ConsentState = consent.advertising ? GRANTED : DENIED;
  const analytics: ConsentState = consent.analytics ? GRANTED : DENIED;
  gtag("consent", "update", {
    ad_storage: ads,
    ad_user_data: ads,
    ad_personalization: ads,
    analytics_storage: analytics,
  });
}
