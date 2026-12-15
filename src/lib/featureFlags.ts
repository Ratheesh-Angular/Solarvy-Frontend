function parseEnvFlag(value: string | undefined): boolean | undefined {
  if (value === undefined || value === "") return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true" || normalized === "1" || normalized === "yes") {
    return true;
  }
  if (normalized === "false" || normalized === "0" || normalized === "no") {
    return false;
  }
  return undefined;
}

/**
 * Customer profile page. Enabled in dev; off in production until
 * VITE_ENABLE_PROFILE_PAGE=true is set at build time.
 */
export const ENABLE_PROFILE_PAGE =
  parseEnvFlag(import.meta.env.VITE_ENABLE_PROFILE_PAGE) ??
  !import.meta.env.PROD;

/**
 * Public /solar-financing page. PUBLICATION GATE: enabled in dev; off in production
 * (the route redirects to the homepage and the page is excluded from the sitemap and
 * prerender) until the client approves the financing partner details, claims and
 * eligibility wording and VITE_ENABLE_SOLAR_FINANCING_PAGE=true is set at build time.
 */
export const ENABLE_SOLAR_FINANCING_PAGE =
  parseEnvFlag(import.meta.env.VITE_ENABLE_SOLAR_FINANCING_PAGE) ??
  !import.meta.env.PROD;

/**
 * Customer projects workspace. Enabled in dev; off in production until
 * VITE_ENABLE_PROJECTS_PAGE=true is set at build time.
 */
export const ENABLE_PROJECTS_PAGE =
  parseEnvFlag(import.meta.env.VITE_ENABLE_PROJECTS_PAGE) ??
  !import.meta.env.PROD;

/**
 * Cookie consent banner, Cookie Policy page, and consent-gated GTM / visitor
 * tracking. Off by default (client request). Set VITE_ENABLE_COOKIE_CONSENT=true
 * at build time to re-enable the full consent flow.
 */
export const ENABLE_COOKIE_CONSENT =
  parseEnvFlag(import.meta.env.VITE_ENABLE_COOKIE_CONSENT) ?? false;