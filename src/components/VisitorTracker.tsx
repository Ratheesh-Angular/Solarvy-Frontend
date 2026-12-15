import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  hasAnalyticsConsent,
  onCookieConsentChanged,
} from "../lib/cookieConsent";
import { ENABLE_COOKIE_CONSENT } from "../lib/featureFlags";
import {
  ensureTrackingSession,
  trackPageLeave,
  trackPageView,
} from "../lib/visitorTracking";

/**
 * Boots anonymous visitor session and records page views on route changes.
 * Also flushes dwell time (page_leave) when the route changes or the tab hides.
 * Skips /admin routes. When cookie consent is enabled, runs only if analytics
 * consent is granted; otherwise tracking always runs.
 */
export default function VisitorTracker() {
  const location = useLocation();
  const [analyticsAllowed, setAnalyticsAllowed] = useState(() =>
    hasAnalyticsConsent(),
  );
  const pathRef = useRef("");
  const activeMsRef = useRef(0);
  const lastTickRef = useRef(0);
  const visibleRef = useRef(
    typeof document === "undefined" ? true : document.visibilityState !== "hidden",
  );

  useEffect(() => {
    if (!ENABLE_COOKIE_CONSENT) return;
    return onCookieConsentChanged((consent) => {
      setAnalyticsAllowed(consent.analytics);
    });
  }, []);

  const accumulate = () => {
    if (visibleRef.current && lastTickRef.current) {
      activeMsRef.current += Date.now() - lastTickRef.current;
      lastTickRef.current = Date.now();
    }
  };

  const flushLeave = () => {
    const path = pathRef.current;
    if (!path) return;
    accumulate();
    const durationMs = activeMsRef.current;
    if (durationMs > 0) {
      trackPageLeave(path, durationMs);
    }
    activeMsRef.current = 0;
    lastTickRef.current = visibleRef.current ? Date.now() : 0;
  };

  useEffect(() => {
    if (!analyticsAllowed) return;
    if (location.pathname.startsWith("/admin")) return;
    void ensureTrackingSession().catch(() => {});
  }, [analyticsAllowed, location.pathname]);

  useEffect(() => {
    if (!analyticsAllowed || location.pathname.startsWith("/admin")) {
      if (pathRef.current) flushLeave();
      pathRef.current = "";
      return;
    }

    if (pathRef.current) {
      flushLeave();
    }

    const nextPath = location.pathname + location.search;
    pathRef.current = nextPath;
    activeMsRef.current = 0;
    visibleRef.current = document.visibilityState !== "hidden";
    lastTickRef.current = visibleRef.current ? Date.now() : 0;

    void trackPageView(nextPath);

    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        flushLeave();
        visibleRef.current = false;
        lastTickRef.current = 0;
      } else {
        visibleRef.current = true;
        lastTickRef.current = Date.now();
      }
    };

    const onPageHide = () => {
      flushLeave();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", onPageHide);
      flushLeave();
      pathRef.current = "";
    };
    // flushLeave reads refs only; intentional dependency on location + consent
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analyticsAllowed, location.pathname, location.search]);

  return null;
}
