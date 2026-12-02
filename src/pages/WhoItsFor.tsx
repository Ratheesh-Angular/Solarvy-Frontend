import "bootstrap/dist/css/bootstrap.min.css";

import PageSeo from "../components/PageSeo";
import MarketingNav from "../components/MarketingNav";
import Breadcrumbs from "../components/Breadcrumbs";
import SeoContentBlock, {
  type SeoContentSection,
} from "../components/SeoContentBlock";
import { getSeoPage, seoProps } from "../seo/seoPages";

const WHO_ITS_FOR_SEO = getSeoPage("/who-its-for");

const WHO_ITS_FOR_SEO_SECTIONS: SeoContentSection[] = [
  {
    heading: "Solar for Homes",
    body: (
      <p>
        Households dealing with high electricity bills, generator costs or
        frequent outages can use Solarvy to understand the solar, inverter and
        battery capacity their home may need.
      </p>
    ),
    link: { to: "/start-assessment", label: "Assess your home" },
  },
  {
    heading: "Offices and Small Businesses",
    body: (
      <p>
        Offices and small businesses can compare their current energy spending
        with possible solar and backup power options to plan more reliable
        operations.
      </p>
    ),
  },
  {
    heading: "Hotels and Hospitality",
    body: (
      <p>
        Hotels depend on uninterrupted power for guests and operations. Solarvy
        helps assess energy demand and options for reducing reliance on
        generators.
      </p>
    ),
  },
  {
    heading: "Schools",
    body: (
      <p>
        Schools can estimate their energy needs and explore solar and backup
        power options that support teaching hours and facilities.
      </p>
    ),
  },
  {
    heading: "Larger Commercial Properties",
    body: (
      <p>
        Factories, hospitals and larger commercial buildings can use Solarvy for
        an early indicative view of energy requirements before commissioning
        detailed engineering studies.
      </p>
    ),
    link: { to: "/start-assessment", label: "Assess your property" },
  },
];

function WhoItsFor() {
  return (
    <div>
      <PageSeo {...seoProps("/who-its-for")} />
      <div className="full-body-color who-its-for-page">
        <section className="hero d-flex align-items-center ass-bannr ">
          <div className="overlay"></div>

          <div className="container-fluid px-lg-4 px-3 position-relative z-1 menu-div ass-div">
            <div className="row align-items-start text-divs gx-3 gx-lg-4">
              <MarketingNav />
              <div className="nav-bottom-section row align-items-center home-page">
                <div className="col-12 col-lg-12 text-white ">
                  <h1 className="bannr-text display-5 ass-page ">
                    {WHO_ITS_FOR_SEO.h1}
                  </h1>

                  <p className="bannr-text-s text-light mt-2 mb-5 ass-page-two">
                    {WHO_ITS_FOR_SEO.intro}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 py-4">
          <Breadcrumbs />
          <div className="row g-4 align-items-start">
            <div className="dashboard-container">
              <h2 className="dashboard-title">Who uses Solarvy</h2>
              <p className="dashboard-subtitle">
                A quick way to see if Solarvy is built for someone like you.
              </p>
            </div>

            <div className="container my-2">
              <div className="row g-3">
                <div className="col-12 col-md-6 col-lg-3">
                  <div className="custom-card h-100">
                    <div className="icon-box-who">
                      <i className="bi bi-house"></i>
                    </div>
                    <h5 className="fw-bold mb-1 rang-head mt-3">Homes</h5>
                    <p className="text-muted small">
                      For households that want to reduce bills, improve backup
                      during outages, or understand the right solar and battery
                      size.
                    </p>

                    <div className="d-flex flex-wrap gap-2 mt-auto">
                      <span className="tag">Bills</span>
                      <span className="tag">Outages</span>
                      <span className="tag">Backup</span>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6 col-lg-3">
                  <div className="custom-card h-100">
                    <div className="icon-box-who">
                      <i className="bi bi-grid"></i>
                    </div>
                    <h5 className="fw-bold mb-1 rang-head mt-3">Businesses</h5>
                    <p className="text-muted small">
                      For SMEs and commercial operators that need to cut diesel
                      cost, improve reliability, and make better energy
                      investment decisions.
                    </p>

                    <div className="d-flex flex-wrap gap-2 mt-auto">
                      <span className="tag">Diesel</span>
                      <span className="tag">Savings</span>
                      <span className="tag">Reliability</span>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6 col-lg-3">
                  <div className="custom-card h-100">
                    <div className="icon-box-who">
                      <i className="bi bi-clipboard-pulse"></i>
                    </div>
                    <h5 className="fw-bold mb-1 rang-head mt-3">
                      Critical facilities
                    </h5>
                    <p className="text-muted small">
                      For hotels, hospitals, offices, and facilities where power
                      interruptions are expensive and resilience matters.
                    </p>

                    <div className="d-flex flex-wrap gap-2 mt-auto">
                      <span className="tag">Hotels</span>
                      <span className="tag">Continuity</span>
                      <span className="tag">Hospitals</span>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6 col-lg-3">
                  <div className="custom-card h-100">
                    <div className="icon-box-who">
                      <i className="bi bi-graph-up"></i>
                    </div>
                    <h5 className="fw-bold mb-1 rang-head mt-3">
                      Developers & advisors
                    </h5>
                    <p className="text-muted small">
                      For early-stage feasibility, Compare Your Power Option,
                      and clearer technical-financial understanding before
                      deeper study.
                    </p>

                    <div className="d-flex flex-wrap gap-2 mt-auto">
                      <span className="tag">Feasibility</span>
                      <span className="tag">Power Option</span>
                      <span className="tag">Planning</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 py-3">
          <div className="row g-4 align-items-start">
            <div className="dashboard-container">
              <h2 className="dashboard-title">What problem are you solving?</h2>
              <p className="dashboard-subtitle">
                What problem are you solving?
              </p>
            </div>

            <div className="container my-2">
              <div className="row g-3">
                <div className="col-12 col-md-6 col-lg-4">
                  <div className="feature-card h-100">
                    <div className="feature-icon">
                      <i className="bi bi-graph-down"></i>
                    </div>

                    <h6 className="fw-semibold mt-3">Reduce diesel use</h6>

                    <p className="text-muted small mb-0">
                      Ideal for users with generator-heavy operations who want
                      to cut fuel cost while keeping power reliable.
                    </p>
                  </div>
                </div>

                <div className="col-12 col-md-6 col-lg-4">
                  <div className="feature-card h-100">
                    <div className="feature-icon">
                      <i className="bi bi-lightning-charge"></i>
                    </div>

                    <h6 className="fw-semibold mt-3">
                      Lower electricity bills
                    </h6>

                    <p className="text-muted small mb-0">
                      Useful for homes and businesses looking for a cleaner,
                      clearer way to understand savings potential.
                    </p>
                  </div>
                </div>

                <div className="col-12 col-md-6 col-lg-4">
                  <div className="feature-card h-100">
                    <div className="feature-icon">
                      <i className="bi bi-graph-up"></i>
                    </div>

                    <h6 className="fw-semibold mt-3">
                      Improve power reliability
                    </h6>

                    <p className="text-muted small mb-0">
                      For users dealing with outages, weak grid conditions, or
                      the need for backup and resilience planning.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 py-3 mb-4">
          <div className="row g-4 align-items-start">
            <div className="dashboard-container">
              <h2 className="dashboard-title">
                Built for different energy setups
              </h2>
              <p className="dashboard-subtitle">
                Solarvy works with real-world energy setups, not just ideal
                solar conditions.
              </p>
            </div>

            <div className="container my-2">
              <div className="row  g-3">
                <div className="col-12 col-md-6">
                  <div className="p-4 shadow-sm rounded-4 ass-first h-100">
                    <div>
                      <h5 className="fw-bold mb-2 rang-head">
                        Common starting points
                      </h5>
                      <small className="text-muted">
                        Whether you rely on the grid, a generator, or a mix,
                        Solarvy adapts to your starting point.
                      </small>
                    </div>
                    <div className="feature-list">
                      <div className="feature-item">
                        <span className="dot-blue"></span>
                        <span className="dots-texts">Grid only</span>
                      </div>

                      <div className="feature-item">
                        <span className="dot-blue"></span>
                        <span className="dots-texts">Grid + generator</span>
                      </div>

                      <div className="feature-item">
                        <span className="dot-blue"></span>
                        <span className="dots-texts">Solar + grid</span>
                      </div>

                      <div className="feature-item">
                        <span className="dot-blue"></span>
                        <span className="dots-texts">Solar + battery</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <div className="p-4 shadow-sm rounded-4 ass-first h-100">
                    <div>
                      <h5 className="fw-bold mb-2 rang-head">
                        Hybrid-focused environments
                      </h5>
                      <small className="text-muted">
                        Ideal for places that depend on multiple power sources
                        and need both reliability and cost control.
                      </small>
                    </div>
                    <div className="feature-list-orange">
                      <div className="feature-item">
                        <span className="dot-orange"></span>
                        <span className="dots-texts">
                          Generator-dependent operations
                        </span>
                      </div>

                      <div className="feature-item">
                        <span className="dot-orange"></span>
                        <span className="dots-texts">
                          Weak or unreliable grids
                        </span>
                      </div>

                      <div className="feature-item">
                        <span className="dot-orange"></span>
                        <span className="dots-texts">
                          Facilities with critical loads
                        </span>
                      </div>

                      <div className="feature-item">
                        <span className="dot-orange"></span>
                        <span className="dots-texts">
                          Users comparing multiple energy strategies
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 pb-4">
          <SeoContentBlock
            sections={WHO_ITS_FOR_SEO_SECTIONS}
            cta={{ label: "Assess Your Property", to: "/start-assessment" }}
          />
        </section>
      </div>
    </div>
  );
}

export default WhoItsFor;
