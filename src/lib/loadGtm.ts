import {
  getCookieConsent,
  hasNonEssentialConsent,
  onCookieConsentChanged,
  type CookieConsent,
} from "./cookieConsent";
import { applyConsentUpdate } from "./consentMode";
import { ENABLE_COOKIE_CONSENT } from "./featureFlags";

const GTM_ID = "GTM-TQ7MSVSS";

let gtmLoaded = false;
let unsubscribe: (() => void) | null = null;

function injectGtm() {
  if (gtmLoaded || typeof document === "undefined") return;
  if (document.getElementById("gtm-script")) {
    gtmLoaded = true;
    return;
  }

  const w = window as Window & { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({
    "gtm.start": new Date().getTime(),
    event: "gtm.js",
  });

  const script = document.createElement("script");
  script.id = "gtm-script";
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(script);

  const noscript = document.createElement("noscript");
  noscript.id = "gtm-noscript";
  const iframe = document.createElement("iframe");
  iframe.src = `https://www.googletagmanager.com/ns.html?id=${GTM_ID}`;
  iframe.height = "0";
  iframe.width = "0";
  iframe.style.display = "none";
  iframe.style.visibility = "hidden";
  noscript.appendChild(iframe);
  document.body.insertBefore(noscript, document.body.firstChild);

  gtmLoaded = true;
}

function syncConsentAndGtm(consent: CookieConsent) {
  applyConsentUpdate(consent);

  const allowed = consent.analytics || consent.advertising;
  if (allowed) {
    injectGtm();
    return;
  }

  // Withdraw after GTM was loaded: deny signals then reload so tags unload.
  if (gtmLoaded) {
    window.location.reload();
  }
}

/** Load GTM when analytics or advertising consent is granted (once per page). */
export function loadGtmIfAllowed() {
  if (!ENABLE_COOKIE_CONSENT) {
    injectGtm();
    return;
  }
  const consent = getCookieConsent();
  if (!consent) return;
  applyConsentUpdate(consent);
  if (hasNonEssentialConsent()) {
    injectGtm();
  }
}

/** Call once from App: apply current consent and react to later changes. */
export function bootstrapGtmConsent() {
  if (!ENABLE_COOKIE_CONSENT) {
    injectGtm();
    return;
  }
  loadGtmIfAllowed();
  if (unsubscribe) return;
  unsubscribe = onCookieConsentChanged((consent) => {
    syncConsentAndGtm(consent);
  });
}
