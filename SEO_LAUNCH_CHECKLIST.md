# SolarVy SEO launch checklist

Canonical host: `https://www.solarvy.ng/`

Complete these steps after deploying the Frontend `dist/` folder to the S3 bucket behind CloudFront (the GitHub Actions workflow in `.github/workflows/deploy.yml` does the build, upload and invalidation automatically on push to `main`).

## 0. How SEO metadata works in this codebase

- **Single source of truth:** `src/seo/seoPages.json` holds the title, description, H1, intro, robots directive and sitemap settings for every static route. Edit copy there.
- **Live app:** each page renders `<PageSeo {...seoProps("/route")} />` (`src/components/PageSeo.tsx`), which emits title, description, canonical, robots, Open Graph, Twitter and `WebPage`/`BreadcrumbList` JSON-LD.
- **`index.html` carries no page-specific tags** (no title, canonical, `og:*`). Adding them there brings back the duplicate-title / homepage-canonical bug found in Search Console.
- **Static HTML for crawlers:** `npm run build` runs
  1. `vite build`
  2. `scripts/prerender-pages.mjs` - writes `dist/index.html` and `dist/<route>/index.html` for every route in `seoPages.json`, and generates `dist/sitemap.xml` (indexable canonical URLs only). The untouched SPA shell is kept as `dist/index.shell.html`.
  3. `scripts/prerender-blogs.mjs` - writes `dist/blog/index.html` and one page per published article, and appends them to `dist/sitemap.xml`.
- **Gated page:** `/solar-financing` is excluded from the build, sitemap and routing in production until `VITE_ENABLE_SOLAR_FINANCING_PAGE=true` is set. Do not enable it until the client has approved the financing partner details, claims and eligibility wording.
- **Indexing rules:** `/request-intro` and the account / financing-flow pages (`/login`, `/signup`, `/profile`, `/projects`, `/assessment-result`, `/explore-financing`, `/financing-options`, `/financing-partners`, `/financing-enquiry`, `/financing-status`) are `noindex, follow` and are not in the sitemap. Do **not** block them in `robots.txt`, otherwise Google cannot see the `noindex`.

## 1. Deploy and verify static SEO files

1. Build: `cd Frontend && npm run build`. Expect both log lines:
   - `[prerender-pages] Prerendered N page(s); sitemap.xml lists 8 URL(s).`
   - `[prerender-blogs] Prerendered /blog and N article(s) ...; sitemap.xml updated.`
2. Upload the full `dist/` contents to the S3 origin (include `robots.txt`, `sitemap.xml`, `og-image.png`, `index.html`, and every route folder such as `start-assessment/index.html`).
3. Invalidate CloudFront: `/*` (the deploy workflow already does this).
4. Confirm responses (PowerShell):

```powershell
curl.exe -sI https://www.solarvy.ng/robots.txt
# Expect: Content-Type: text/plain (not text/html)

curl.exe -sI https://www.solarvy.ng/sitemap.xml
# Expect: Content-Type: application/xml or text/xml (not text/html)

curl.exe -s https://www.solarvy.ng/robots.txt
curl.exe -s https://www.solarvy.ng/sitemap.xml | Select-Object -First 30
```

If either URL still returns HTML, the new files were not uploaded or CloudFront is still serving a cached SPA fallback.

SPA custom error responses (`404 -> /index.html`) are fine. They must not override objects that exist in the bucket.

## 2. CloudFront / Route 53 - apex to www redirect

Goal: `https://solarvy.ng/*` -> **301** -> `https://www.solarvy.ng/*`

HTTP to HTTPS already works. Do not change that. The combined function in section 4 already contains the apex redirect, so use that single function on the viewer-request of the default behavior.

Verify:

```powershell
curl.exe -sI https://solarvy.ng/
# Expect: 301 Location: https://www.solarvy.ng/
```

WAF / bot settings: do not enable challenges that block Googlebot. The current setup does not block Googlebot; keep it that way.

## 3. Google Search Console

1. Open [Google Search Console](https://search.google.com/search-console).
2. Add URL-prefix property: `https://www.solarvy.ng/`
   - Optional: also add Domain property `solarvy.ng` (covers www + apex).
3. Verify ownership:
   - **HTML tag** (preferred with this codebase): copy the verification meta from GSC, paste it into `Frontend/index.html` replacing the commented placeholder, rebuild, redeploy, then click Verify.
   - Or use DNS TXT on the domain.
4. Sitemaps -> add `https://www.solarvy.ng/sitemap.xml` (resubmit after each deploy that changes pages).
5. URL Inspection -> **Test Live URL** for each page below and confirm the rendered HTML has one `<title>`, the right canonical and `og:url`, then **Request indexing**:
   - `/`, `/start-assessment`, `/how-it-works`, `/who-its-for`, `/matched-installers`, `/expert-review`, `/sample-results`, `/blog`
6. Monitor **Page indexing** and **Performance** over the following days and weeks. New sites can take time even after a correct setup.

## 4. CloudFront Function: serve prerendered pages and the blog

S3 REST origins do not resolve `index.html` inside folders, so `/start-assessment` must be rewritten to `/start-assessment/index.html` at the edge. Routes with no prerendered file keep using the existing 404 -> `/index.html` SPA fallback.

In AWS Console -> CloudFront -> Functions, create (or replace) a **viewer-request** function and associate it with the default behavior of the `www.solarvy.ng` distribution:

```javascript
function handler(event) {
  var request = event.request;
  var host = request.headers.host ? request.headers.host.value : '';

  // Apex -> www (301), preserving path and query string.
  if (host === 'solarvy.ng') {
    var qs = Object.keys(request.querystring).map(function (k) {
      var q = request.querystring[k];
      if (q.multiValue) {
        return q.multiValue.map(function (v) { return k + '=' + v.value; }).join('&');
      }
      return k + (q.value ? '=' + q.value : '');
    }).join('&');
    return {
      statusCode: 301,
      statusDescription: 'Moved Permanently',
      headers: { location: { value: 'https://www.solarvy.ng' + request.uri + (qs ? '?' + qs : '') } }
    };
  }

  var uri = request.uri;

  // Prerendered marketing / utility pages (list = routes in src/seo/seoPages.json, excluding "/").
  // Add /solar-financing here only after the page is approved and published.
  var PAGES = /^\/(start-assessment|how-it-works|who-its-for|matched-installers|expert-review|sample-results|request-intro|about|contact|terms-of-use|privacy-policy|assessment-result|explore-financing|financing-options|financing-partners|financing-enquiry|financing-status|login|signup|profile|projects)\/?$/;

  // Prerendered blog pages: /blog, /blog/<slug>
  var BLOG = /^\/blog(\/[a-z0-9]+(?:-[a-z0-9]+)*)?\/?$/;

  if (PAGES.test(uri) || BLOG.test(uri)) {
    request.uri = uri.replace(/\/?$/, '/index.html');
  }

  return request;
}
```

`/` is served from `index.html` (already prerendered with homepage tags). A blog post published after the last deploy has no file in S3; the request falls through to the SPA fallback and still loads in the browser.

Keep this route list in sync with `src/seo/seoPages.json` whenever a route is added.

## 5. Blog pages (prerender and invalidation)

Blog posts are written in the admin panel (`/admin/blogs`) and appear in the SPA immediately. Crawlers and social previews (WhatsApp, LinkedIn, X, Facebook) read the static HTML, which is generated **at build time**, so after publishing, editing or unpublishing a post, rebuild and redeploy the frontend.

`scripts/prerender-blogs.mjs`:

- fetches all published posts from `${VITE_API_URL}/api/blogs/feed` (override with `PRERENDER_API_URL`)
- writes `dist/blog/index.html` and `dist/blog/<slug>/index.html` with per-page title, description, canonical, OG/Twitter/`article:*` tags, `BlogPosting` JSON-LD and the article HTML
- appends `/blog` and every published post (with `lastmod`) to the generated sitemap

If the API is unreachable it prints a `[prerender-blogs] WARNING` and leaves the build otherwise untouched (the `/blog` listing from `prerender-pages.mjs` remains as a fallback).

Re-run only one step against an existing `dist/`: `npm run prerender:pages` or `npm run prerender:blogs`.

Backend requirement: set `API_URL=https://api.solarvy.ng` in the backend `.env` so uploaded blog image URLs are public absolute URLs (they are used as `og:image`).

Per-article SEO is set in the admin editor (meta title, meta description, featured image alt). Give every article a descriptive meta title (the article title plus ` | SolarVy` is a good default) and a 120-160 character meta description. Check existing articles: one published article currently has the meta title "Estimated system cost", which should be replaced.

Verify what crawlers see (raw HTML, no JavaScript):

```powershell
curl.exe -s https://www.solarvy.ng/start-assessment | Select-String "<title|rel=`"canonical`"|og:url|name=`"robots`"|<h1"
# Expect exactly one title, canonical and og:url ending in /start-assessment, robots "index, follow", one h1

curl.exe -s https://www.solarvy.ng/blog/YOUR-POST-SLUG | Select-String "<title|og:title|og:image|og:type"
curl.exe -s https://www.solarvy.ng/sitemap.xml | Select-String "<loc>"
```

Optional: check social cards with the [Facebook Sharing Debugger](https://developers.facebook.com/tools/debug/) or [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) (use "Scrape again" after edits).

## 6. Success criteria

- [ ] `/robots.txt` is `text/plain` and lists the sitemap
- [ ] `/sitemap.xml` is XML with `https://www.solarvy.ng` URLs only, no `noindex` pages and no `/solar-financing` (until approved)
- [ ] Every indexable page's raw HTML has exactly one `<title>`, one canonical equal to its own URL, `og:url` equal to the canonical, and one `<h1>`
- [ ] `/request-intro` and the account / financing-flow pages return `noindex, follow`
- [ ] `https://solarvy.net` and `https://solarvy.ng` 301 to `https://www.solarvy.ng`
- [ ] GSC property verified; sitemap submitted; key pages inspected with Test Live URL and indexing requested
- [ ] Googlebot is not blocked by CDN/WAF
- [ ] `/blog/<slug>` raw HTML shows the post title, `og:type=article`, and featured image
- [ ] `/sitemap.xml` lists `/blog` and every published post
- [ ] Client has approved financing wording before `VITE_ENABLE_SOLAR_FINANCING_PAGE=true` is set and the `PAGES` regex above includes `solar-financing`
