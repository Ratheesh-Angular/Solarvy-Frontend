import seoData from "./seoPages.json";

export type SeoRobots = "index, follow" | "noindex, follow" | "noindex, nofollow";

export type SeoPageEntry = {
  title: string;
  description: string;
  h1: string;
  intro: string;
  robots?: string;
  /** Name of the build-time env flag that must be "true" before this page is published/indexed. */
  gated?: string;
  sitemap?: { changefreq: string; priority: string };
};

export const SEO_SITE_ORIGIN: string = seoData.siteOrigin;

const PAGES = seoData.pages as Record<string, SeoPageEntry>;

/** Single source of truth for per-page metadata (also read by scripts/prerender-pages.mjs). */
export function getSeoPage(path: string): SeoPageEntry {
  const entry = PAGES[path];
  if (!entry) {
    throw new Error(`No SEO entry defined for ${path} in src/seo/seoPages.json`);
  }
  return entry;
}

/** Props for <PageSeo /> for a route defined in seoPages.json. */
export function seoProps(path: string) {
  const entry = getSeoPage(path);
  return {
    title: entry.title,
    description: entry.description,
    path,
    robots: (entry.robots as SeoRobots | undefined) ?? undefined,
  };
}
