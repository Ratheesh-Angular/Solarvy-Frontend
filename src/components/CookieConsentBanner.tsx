import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  acceptAllCookies,
  getCookieConsent,
  hasCookieDecision,
  onCookieConsentChanged,
  onCookiePreferencesOpen,
  rejectNonEssentialCookies,
  setCookieConsent,
} from "../lib/cookieConsent";
import "../css/cookie-consent.css";

export default function CookieConsentBanner() {
  const location = useLocation();
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);

  useEffect(() => {
    if (!hasCookieDecision()) {
      setVisible(true);
      setManaging(false);
      setAnalytics(false);
      setAdvertising(false);
    }

    const unsubOpen = onCookiePreferencesOpen(() => {
      const existing = getCookieConsent();
      setAnalytics(existing?.analytics ?? false);
      setAdvertising(existing?.advertising ?? false);
      setManaging(true);
      setVisible(true);
    });

    const unsubChanged = onCookieConsentChanged(() => {
      setVisible(false);
      setManaging(false);
    });

    return () => {
      unsubOpen();
      unsubChanged();
    };
  }, []);

  if (location.pathname.startsWith("/admin") || !visible) {
    return null;
  }

  const handleAcceptAll = () => {
    acceptAllCookies();
  };

  const handleReject = () => {
    rejectNonEssentialCookies();
  };

  const handleSavePreferences = () => {
    setCookieConsent({ analytics, advertising });
  };

  const openManage = () => {
    const existing = getCookieConsent();
    setAnalytics(existing?.analytics ?? false);
    setAdvertising(existing?.advertising ?? false);
    setManaging(true);
  };

  return (
    <div className="cookie-consent" role="dialog" aria-labelledby="cookie-consent-title" aria-live="polite">
      <div className="cookie-consent-panel">
        <h2 id="cookie-consent-title" className="cookie-consent-title">
          We use cookies
        </h2>
        <p className="cookie-consent-copy">
          SolarVy uses necessary cookies to run the site, optional analytics to
          understand usage, and optional advertising cookies (including tags
          such as Meta Pixel via Google Tag Manager) for marketing. See our{" "}
          <Link to="/cookie-policy">Cookie Policy</Link> and{" "}
          <Link to="/privacy-policy">Privacy Policy</Link>.
        </p>

        {managing && (
          <div className="cookie-consent-prefs">
            <div className="cookie-consent-pref">
              <div className="cookie-consent-pref-text">
                <span className="cookie-consent-pref-label">Necessary</span>
                <p className="cookie-consent-pref-desc">
                  Required for core features such as login, assessments, and
                  saved preferences. Always on.
                </p>
              </div>
              <label className="cookie-consent-switch">
                <input type="checkbox" checked disabled aria-label="Necessary cookies always on" />
                <span className="cookie-consent-switch-track" />
              </label>
            </div>

            <div className="cookie-consent-pref">
              <div className="cookie-consent-pref-text">
                <span className="cookie-consent-pref-label">Analytics</span>
                <p className="cookie-consent-pref-desc">
                  Helps us measure traffic and improve SolarVy via Google Tag
                  Manager measurement tags and first-party visitor analytics.
                </p>
              </div>
              <label className="cookie-consent-switch">
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  aria-label="Allow analytics cookies"
                />
                <span className="cookie-consent-switch-track" />
              </label>
            </div>

            <div className="cookie-consent-pref">
              <div className="cookie-consent-pref-text">
                <span className="cookie-consent-pref-label">Advertising</span>
                <p className="cookie-consent-pref-desc">
                  Allows advertising and remarketing tags (for example Meta
                  Pixel) loaded through Google Tag Manager.
                </p>
              </div>
              <label className="cookie-consent-switch">
                <input
                  type="checkbox"
                  checked={advertising}
                  onChange={(e) => setAdvertising(e.target.checked)}
                  aria-label="Allow advertising cookies"
                />
                <span className="cookie-consent-switch-track" />
              </label>
            </div>
          </div>
        )}

        <div className="cookie-consent-actions">
          {managing ? (
            <>
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn--primary"
                onClick={handleSavePreferences}
              >
                Save preferences
              </button>
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn--ghost"
                onClick={() => {
                  if (hasCookieDecision()) {
                    setVisible(false);
                    setManaging(false);
                  } else {
                    setManaging(false);
                  }
                }}
              >
                Back
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn--primary"
                onClick={handleAcceptAll}
              >
                Accept all
              </button>
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn--secondary"
                onClick={handleReject}
              >
                Reject non-essential
              </button>
              <button
                type="button"
                className="cookie-consent-btn cookie-consent-btn--ghost"
                onClick={openManage}
              >
                Manage preferences
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
