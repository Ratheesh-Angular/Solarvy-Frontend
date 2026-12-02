import { Helmet } from "react-helmet-async";
import { SEO_SITE_ORIGIN, type SeoRobots } from "../seo/seoPages";

const SITE_ORIGIN = SEO_SITE_ORIGIN;
const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-image.png`;
const DEFAULT_OG_IMAGE_ALT =
  "Solarvy - independent Nigerian energy decision platform for solar and backup power";

export type PageSeoProps = {
  title: string;
  description: string;
  path: string;
  /** Legacy shortcut: "noindex, nofollow". Prefer `robots` for new pages. */
  noindex?: boolean;
  /** Explicit robots directive; takes precedence over `noindex`. */
  robots?: SeoRobots;
  ogImage?: string;
  ogImageAlt?: string;
  ogType?: "website" | "article";
  publishedTime?: string | null;
  modifiedTime?: string | null;
  author?: string;
  section?: string;
  tags?: string[];
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
};

/** "Free Solar Assessment in Nigeria | Solarvy" -> "Free Solar Assessment in Nigeria" */
function breadcrumbName(title: string): string {
  return title.split(" | ")[0]?.trim() || title;
}

/** WebPage + BreadcrumbList structured data for indexable, non-article pages. */
function buildWebPageJsonLd({
  title,
  description,
  canonical,
  path,
}: {
  title: string;
  description: string;
  canonical: string;
  path: string;
}) {
  const webPage = {
    "@type": "WebPage",
    "@id": `${canonical}#webpage`,
    url: canonical,
    name: title,
    description,
    inLanguage: "en-NG",
    isPartOf: { "@id": `${SITE_ORIGIN}/#website` },
  };
  if (path === "/") return { "@context": "https://schema.org", "@graph": [webPage] };
  return {
    "@context": "https://schema.org",
    "@graph": [
      webPage,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_ORIGIN}/` },
          { "@type": "ListItem", position: 2, name: breadcrumbName(title), item: canonical },
        ],
      },
    ],
  };
}

export default function PageSeo({
  title,
  description,
  path,
  noindex = false,
  robots,
  ogImage = DEFAULT_OG_IMAGE,
  ogImageAlt,
  ogType = "website",
  publishedTime,
  modifiedTime,
  author,
  section,
  tags,
  jsonLd,
}: PageSeoProps) {
  const canonical = path === "/" ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;
  const isArticle = ogType === "article";
  const robotsContent: string =
    robots ?? (noindex ? "noindex, nofollow" : "index, follow");
  const isDefaultImage = ogImage === DEFAULT_OG_IMAGE;
  const imageAlt = ogImageAlt ?? (isDefaultImage ? DEFAULT_OG_IMAGE_ALT : undefined);
  const isIndexable = robotsContent.startsWith("index");
  const webPageLd =
    isIndexable && !isArticle
      ? buildWebPageJsonLd({ title, description, canonical, path })
      : null;

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonical} />
      <meta name="robots" content={robotsContent} />
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content="SolarVy" />
      <meta property="og:locale" content="en_NG" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonical} />
      <meta property="og:image" content={ogImage} />
      {isDefaultImage ? <meta property="og:image:width" content="1200" /> : null}
      {isDefaultImage ? <meta property="og:image:height" content="630" /> : null}
      {imageAlt ? <meta property="og:image:alt" content={imageAlt} /> : null}
      {isArticle && publishedTime ? (
        <meta property="article:published_time" content={publishedTime} />
      ) : null}
      {isArticle && modifiedTime ? (
        <meta property="article:modified_time" content={modifiedTime} />
      ) : null}
      {isArticle && author ? <meta property="article:author" content={author} /> : null}
      {isArticle && section ? <meta property="article:section" content={section} /> : null}
      {isArticle && tags
        ? tags.map((tag) => <meta key={tag} property="article:tag" content={tag} />)
        : null}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      {imageAlt ? <meta name="twitter:image:alt" content={imageAlt} /> : null}
      {webPageLd ? (
        <script type="application/ld+json">{JSON.stringify(webPageLd)}</script>
      ) : null}
      {jsonLd ? (
        <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>
      ) : null}
    </Helmet>
  );
}
