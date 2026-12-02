import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type SeoContentSection = {
  /** Rendered as an <h2>. */
  heading: string;
  body: ReactNode;
  link?: { to: string; label: string };
};

type SeoContentBlockProps = {
  sections: SeoContentSection[];
  /** Small-print note shown under the sections. */
  disclaimer?: string;
  /** Primary call to action. Use `to` for a route or `href` for an in-page anchor. */
  cta?: { label: string; to?: string; href?: string };
  /** Optional intro heading for the whole block (rendered as <h2>). */
  title?: string;
};

/** Crawlable on-page copy (H2 sections, internal links, CTA) for marketing pages. */
export default function SeoContentBlock({
  sections,
  disclaimer,
  cta,
  title,
}: SeoContentBlockProps) {
  return (
    <section className="seo-content-block" aria-label={title ?? "More information"}>
      {title ? <h2 className="seo-content-title">{title}</h2> : null}
      <div className="row g-4">
        {sections.map((section) => (
          <div className="col-md-6" key={section.heading}>
            <div className="seo-content-card">
              <h2 className="seo-content-heading">{section.heading}</h2>
              <div className="seo-content-body">{section.body}</div>
              {section.link ? (
                <Link className="seo-content-link" to={section.link.to}>
                  {section.link.label}
                </Link>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      {disclaimer ? <p className="seo-content-disclaimer">{disclaimer}</p> : null}
      {cta ? (
        <div className="seo-content-cta-wrap">
          {cta.to ? (
            <Link className="seo-content-cta" to={cta.to}>
              {cta.label}
            </Link>
          ) : (
            <a className="seo-content-cta" href={cta.href}>
              {cta.label}
            </a>
          )}
        </div>
      ) : null}
    </section>
  );
}
