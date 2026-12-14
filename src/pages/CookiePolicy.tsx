import { Link } from "react-router-dom";
import BlogHero from "../components/BlogHero";
import Breadcrumbs from "../components/Breadcrumbs";
import PageSeo from "../components/PageSeo";
import { openCookiePreferences } from "../lib/cookieConsent";
import { seoProps } from "../seo/seoPages";
import "../css/blog.css";
import "../css/static-pages.css";

function CookiePolicy() {
  return (
    <div className="static-page blog-page">
      <PageSeo {...seoProps("/cookie-policy")} />
      <div className="full-body-color">
        <BlogHero
          title="Cookie Policy"
          subtitle="How SolarVy uses cookies and similar technologies on this website."
        />

        <section className="container-fluid px-lg-4 py-4">
          <Breadcrumbs />
          <p className="static-legal-updated">Last updated: 14 December 2026</p>
          <div className="static-legal-content">
            <p>
              This Cookie Policy explains how SolarVy (“we”, “us”) uses cookies
              and similar technologies when you visit{" "}
              <a href="https://www.solarvy.ng">www.solarvy.ng</a> and related
              SolarVy web services. It should be read together with our{" "}
              <Link to="/privacy-policy">Privacy Policy</Link>.
            </p>

            <h2>1. What Are Cookies and Similar Technologies?</h2>
            <p>
              Cookies are small text files stored on your device by a website.
              Similar technologies include local storage, session storage and
              pixels that help a site remember preferences, keep you signed in,
              or understand how the site is used.
            </p>

            <h2>2. How We Categorise Cookies</h2>
            <p>SolarVy groups cookies and similar technologies as follows:</p>
            <h3>Necessary</h3>
            <p>
              These are required for the website to function. They support core
              features such as authentication, assessment drafts, chat session
              continuity and financing preferences stored on your device.
              Necessary technologies cannot be switched off through our cookie
              banner.
            </p>
            <h3>Analytics</h3>
            <p>
              These help us understand how visitors use SolarVy so we can
              improve performance and content. Analytics are optional and only
              run after you accept them (or enable them under Manage
              preferences).
            </p>
            <h3>Advertising</h3>
            <p>
              These support marketing and remarketing tags (for example Meta
              Pixel) delivered through Google Tag Manager. Advertising is
              optional and only runs after you accept Advertising (or Accept
              all).
            </p>

            <h2>3. Optional Technologies We Use</h2>
            <p>
              Before any optional tags run, SolarVy sets Google Consent Mode v2
              defaults to denied for advertising and analytics storage. Your
              banner choice then updates those signals.
            </p>
            <p>When analytics consent is given, SolarVy may use:</p>
            <ul>
              <li>
                <strong>Google Tag Manager (GTM)</strong> — to load and manage
                measurement tags configured for SolarVy.
              </li>
              <li>
                <strong>First-party visitor analytics</strong> — anonymous
                visitor and session identifiers stored in your browser’s local
                storage (for example <code>solarvy_visitor_id</code> and{" "}
                <code>solarvy_session_id</code>) so we can measure page views
                and key product events without identifying you by name.
              </li>
            </ul>
            <p>When advertising consent is given, SolarVy may use:</p>
            <ul>
              <li>
                <strong>Advertising tags via GTM</strong> — such as Meta Pixel
                and similar marketing pixels configured in the SolarVy GTM
                container. These only operate after Advertising consent.
              </li>
            </ul>
            <p>
              GTM loads only after Analytics and/or Advertising is allowed.
              First-party visitor analytics require Analytics consent. If you
              reject non-essential cookies or turn both off, GTM and first-party
              visitor analytics will not run for that choice.
            </p>

            <h2>4. Your Choices</h2>
            <p>
              On your first visit (and whenever you reopen cookie settings), you
              can:
            </p>
            <ul>
              <li>
                <strong>Accept all</strong> — allow Necessary, Analytics and
                Advertising;
              </li>
              <li>
                <strong>Reject non-essential</strong> — Necessary only;
              </li>
              <li>
                <strong>Manage preferences</strong> — choose Analytics and
                Advertising on or off, then save.
              </li>
            </ul>
            <p>
              You can change your mind at any time via{" "}
              <button
                type="button"
                className="footer-link-nav"
                style={{
                  display: "inline",
                  padding: 0,
                  border: "none",
                  background: "none",
                  color: "#174c90",
                  font: "inherit",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
                onClick={() => openCookiePreferences()}
              >
                Cookie settings
              </button>{" "}
              in the website footer, or the control below.
            </p>
            <p>
              <button
                type="button"
                className="static-about-cta"
                onClick={() => openCookiePreferences()}
              >
                Open cookie settings
              </button>
            </p>

            <h2>5. How Long Preferences Last</h2>
            <p>
              Your cookie choice is stored in your browser (local storage key{" "}
              <code>solarvy_cookie_consent</code>) so we remember it on return
              visits. Clearing site data or using another browser or device will
              prompt the banner again.
            </p>

            <h2>6. More Information</h2>
            <p>
              For how we handle personal information more broadly, see our{" "}
              <Link to="/privacy-policy">Privacy Policy</Link>. Questions:{" "}
              <a href="mailto:info@solarvy.ng">info@solarvy.ng</a>.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}

export default CookiePolicy;
