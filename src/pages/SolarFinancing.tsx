import { Link } from "react-router-dom";
import BlogHero from "../components/BlogHero";
import Breadcrumbs from "../components/Breadcrumbs";
import PageSeo from "../components/PageSeo";
import SeoContentBlock, {
  type SeoContentSection,
} from "../components/SeoContentBlock";
import { getSeoPage, seoProps } from "../seo/seoPages";
import "../css/blog.css";
import "../css/static-pages.css";

/*
 * PUBLICATION GATE (client SEO guide, page 10): this page must not be published until the
 * financing partner details, claims and eligibility wording are approved by the client.
 * It is only reachable when ENABLE_SOLAR_FINANCING_PAGE is true (see src/lib/featureFlags.ts)
 * and is excluded from the sitemap and prerender otherwise. Do not name partners, quote rates
 * or imply approval here without client sign-off.
 */

const SOLAR_FINANCING_SEO = getSeoPage("/solar-financing");

const SOLAR_FINANCING_SECTIONS: SeoContentSection[] = [
  {
    heading: "How Solar Financing May Work",
    body: (
      <p>
        Instead of paying the full cost of a solar system upfront, some
        customers explore payment structures offered by third-party financing
        providers. Whether a structure is available to you depends on the
        provider, your circumstances and your project.
      </p>
    ),
  },
  {
    heading: "Home and Business Options",
    body: (
      <p>
        Homes and businesses have different needs and may be offered different
        options. A clear picture of your energy needs and indicative system
        cost is the usual starting point for any financing conversation.
      </p>
    ),
    link: { to: "/start-assessment", label: "Start your free assessment" },
  },
  {
    heading: "Partner Requirements",
    body: (
      <p>
        Financing providers set their own eligibility requirements and
        documentation. Availability, eligibility, rates and approval are
        determined by the financing providers.
      </p>
    ),
  },
  {
    heading: "How Solarvy Helps",
    body: (
      <p>
        Solarvy helps you understand your energy needs and indicative costs
        first, and can explore financing options through its partners. Solarvy
        is not a lender and does not approve financing.
      </p>
    ),
  },
];

const SOLAR_FINANCING_FAQS = [
  {
    question: "Is Solarvy a lender?",
    answer:
      "No. Solarvy is an independent energy decision platform. Financing is offered by third-party providers who make their own decisions on eligibility and approval.",
  },
  {
    question: "Will my financing application be approved?",
    answer:
      "Approval is decided by the financing provider, not by Solarvy. Availability, eligibility and rates vary by provider and by project.",
  },
  {
    question: "Where should I start?",
    answer:
      "Start with a free energy assessment so you understand your indicative system size and cost before you explore financing options.",
  },
];

const FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: SOLAR_FINANCING_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

function SolarFinancing() {
  return (
    <div className="static-page blog-page">
      <PageSeo {...seoProps("/solar-financing")} jsonLd={FAQ_JSON_LD} />
      <div className="full-body-color">
        <BlogHero
          title={SOLAR_FINANCING_SEO.h1}
          subtitle={SOLAR_FINANCING_SEO.intro}
        />

        <section className="container-fluid px-lg-4 py-4">
          <Breadcrumbs />
          <SeoContentBlock
            sections={SOLAR_FINANCING_SECTIONS}
            disclaimer="Financing is provided by third-party partners. Solarvy does not guarantee availability, eligibility, rates or approval."
          />

          <div className="seo-content-block">
            <h2 className="seo-content-title">FAQs</h2>
            <div className="home-faq-list">
              {SOLAR_FINANCING_FAQS.map((faq) => (
                <details key={faq.question} className="home-faq-item">
                  <summary>{faq.question}</summary>
                  <p>{faq.answer}</p>
                </details>
              ))}
            </div>
            <div className="seo-content-cta-wrap">
              <Link className="seo-content-cta" to="/start-assessment">
                Explore Available Options
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export default SolarFinancing;
