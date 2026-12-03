/**
 * Build-time prerender for the static marketing/utility routes.
 *
 * Runs after `vite build` and before prerender-blogs.mjs. For every route in
 * src/seo/seoPages.json it writes real <head> tags (title, description, canonical, robots,
 * Open Graph, Twitter, WebPage JSON-LD) plus the page H1/intro into static HTML:
 *
 *   dist/index.html                     <- "/" (the pristine SPA shell is kept as dist/index.shell.html)
 *   dist/<route>/index.html             <- every other route, e.g. dist/start-assessment/index.html
 *   dist/sitemap.xml                    <- indexable canonical URLs only (blog posts added by prerender-blogs.mjs)
 *
 * Crawlers and social scrapers get correct tags without running JavaScript. When the app boots,
 * src/main.tsx removes every [data-prerender] element and PageSeo renders the live tags.
 *
 * Gated pages (e.g. /solar-financing) are skipped unless their VITE_ENABLE_* flag is "true".
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadEnv } from "vite";
import { distDir, escapeHtml, loadSeoConfig, readShellTemplate, root } from "./seo-shared.mjs";

const DEFAULT_ROBOTS = "index, follow";

function log(message) {
  console.log(`[prerender-pages] ${message}`);
}

function warn(message) {
  console.warn(`[prerender-pages] WARNING: ${message}`);
}

function isFlagEnabled(env, name) {
  const value = String(process.env[name] ?? env[name] ?? "").trim().toLowerCase();
  return value === "true" || value === "1" || value === "yes";
}

function canonicalFor(siteOrigin, route) {
  return route === "/" ? `${siteOrigin}/` : `${siteOrigin}${route}`;
}

function breadcrumbName(title) {
  return (title.split(" | ")[0] || title).trim();
}

function webPageJsonLd(siteOrigin, route, entry, canonical) {
  const webPage = {
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: entry.title,
    description: entry.description,
    inLanguage: "en-NG",
    isPartOf: { "@id": `${siteOrigin}/#website` },
  };
  const graph = [webPage];
  if (route !== "/") {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${siteOrigin}/` },
        { "@type": "ListItem", position: 2, name: breadcrumbName(entry.title), item: canonical },
      ],
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

function headTags(siteOrigin, route, entry) {
  const canonical = canonicalFor(siteOrigin, route);
  const robots = entry.robots || DEFAULT_ROBOTS;
  const indexable = robots.startsWith("index");
  const title = escapeHtml(entry.title);
  const description = escapeHtml(entry.description);
  const image = `${siteOrigin}/og-image.png`;
  const imageAlt = escapeHtml(
    "Solarvy - independent Nigerian energy decision platform for solar and backup power",
  );
  const lines = [
    `<title data-prerender>${title}</title>`,
    `<meta data-prerender name="description" content="${description}" />`,
    `<link data-prerender rel="canonical" href="${escapeHtml(canonical)}" />`,
    `<meta data-prerender name="robots" content="${escapeHtml(robots)}" />`,
    `<meta data-prerender property="og:type" content="website" />`,
    `<meta data-prerender property="og:site_name" content="SolarVy" />`,
    `<meta data-prerender property="og:locale" content="en_NG" />`,
    `<meta data-prerender property="og:title" content="${title}" />`,
    `<meta data-prerender property="og:description" content="${description}" />`,
    `<meta data-prerender property="og:url" content="${escapeHtml(canonical)}" />`,
    `<meta data-prerender property="og:image" content="${escapeHtml(image)}" />`,
    `<meta data-prerender property="og:image:width" content="1200" />`,
    `<meta data-prerender property="og:image:height" content="630" />`,
    `<meta data-prerender property="og:image:alt" content="${imageAlt}" />`,
    `<meta data-prerender name="twitter:card" content="summary_large_image" />`,
    `<meta data-prerender name="twitter:title" content="${title}" />`,
    `<meta data-prerender name="twitter:description" content="${description}" />`,
    `<meta data-prerender name="twitter:image" content="${escapeHtml(image)}" />`,
    `<meta data-prerender name="twitter:image:alt" content="${imageAlt}" />`,
  ];
  if (indexable) {
    const json = JSON.stringify(webPageJsonLd(siteOrigin, route, entry, canonical)).replace(/</g, "\\u003c");
    lines.push(`<script type="application/ld+json" data-prerender>${json}</script>`);
  }
  return lines.map((line) => `    ${line}`).join("\n");
}

const BODY_STYLE =
  // Crawler-only content: visually hidden (not display:none) so it never flashes before the app mounts.
  '<style data-prerender>.seo-prerender{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);white-space:nowrap;border:0}</style>';

function bodyHtml(entry) {
  const indexable = (entry.robots || DEFAULT_ROBOTS).startsWith("index");
  const links = indexable
    ? `<p><a href="/start-assessment">Start your free energy assessment</a> · <a href="/how-it-works">How Solarvy works</a> · <a href="/blog">Solar guides</a></p>`
    : "";
  return `<div class="seo-prerender"><h1>${escapeHtml(entry.h1)}</h1>${
    entry.intro ? `<p>${escapeHtml(entry.intro)}</p>` : ""
  }${links}</div>`;
}

function renderPage(template, siteOrigin, route, entry) {
  const head = `${headTags(siteOrigin, route, entry)}\n    ${BODY_STYLE}`;
  return template
    .replace(/\s*<\/head>/i, `\n${head}\n  </head>`)
    .replace(/<div id="root"><\/div>/i, `<div id="root">${bodyHtml(entry)}</div>`);
}

function buildSitemap(siteOrigin, entries, defaultLastmod) {
  const urls = entries.map(
    ([route, entry]) => `  <url>
    <loc>${escapeHtml(canonicalFor(siteOrigin, route))}</loc>
    <lastmod>${entry.sitemap.lastmod || defaultLastmod}</lastmod>
    <changefreq>${entry.sitemap.changefreq}</changefreq>
    <priority>${entry.sitemap.priority}</priority>
  </url>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`;
}

async function main() {
  const mode = process.env.PRERENDER_MODE || process.env.NODE_ENV || "production";
  const env = loadEnv(mode, root, "");

  let template;
  try {
    template = await readShellTemplate();
  } catch (error) {
    warn(`${error instanceof Error ? error.message : error} Skipping page prerender.`);
    return;
  }

  const config = await loadSeoConfig();
  const { siteOrigin } = config;
  const defaultLastmod = config.defaultLastmod || new Date().toISOString().slice(0, 10);
  const published = [];
  const skipped = [];

  for (const [route, entry] of Object.entries(config.pages)) {
    if (entry.gated && !isFlagEnabled(env, entry.gated)) {
      skipped.push(route);
      continue;
    }
    published.push([route, entry]);
  }

  for (const [route, entry] of published) {
    const html = renderPage(template, siteOrigin, route, entry);
    const target =
      route === "/" ? path.join(distDir, "index.html") : path.join(distDir, route.replace(/^\//, ""), "index.html");
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, html, "utf8");
  }

  const sitemapEntries = published.filter(
    ([, entry]) => entry.sitemap && (entry.robots || DEFAULT_ROBOTS).startsWith("index"),
  );
  await writeFile(path.join(distDir, "sitemap.xml"), buildSitemap(siteOrigin, sitemapEntries, defaultLastmod), "utf8");

  log(
    `Prerendered ${published.length} page(s); sitemap.xml lists ${sitemapEntries.length} URL(s).` +
      (skipped.length ? ` Skipped gated page(s): ${skipped.join(", ")}.` : ""),
  );
}

main().catch((error) => {
  warn(`Unexpected error: ${error instanceof Error ? error.stack : error}. SPA build left unchanged.`);
});
