import { useEffect, useState } from "react";
import bttnarrow from "../assets/images/btton-arrow.png";
import bttnarrowhite from "../assets/images/btton-arrow-white.png";
import one from "../assets/images/1.png";
import two from "../assets/images/2.png";
import three from "../assets/images/3.png";
import onee from "../assets/images/11.png";
import twoo from "../assets/images/22.png";
import threee from "../assets/images/33.png";
import blur from "../assets/images/Overlay+Border+OverlayBlur.png";
import linkone from "../assets/images/Link2.png";
import linktwo from "../assets/images/Link3.png";
import link from "../assets/images/Link1.png";
import enery from "../assets/images/energy.png";
import { Link, useNavigate } from "react-router-dom";
import { ApiError } from "../lib/api";
import { createAssessmentDraft } from "../lib/assessmentApi";
import {
  formatIntegerWithCommas,
  parseFormattedNumber,
  quickFormToAssessmentForm,
} from "../lib/assessmentConstants";
import type { QuickAssessmentFormData } from "../types/assessment";
import {
  matchNigeriaState,
  resolveUserLocation,
} from "../lib/geolocation";
import { NIGERIA_STATE_LABELS } from "../lib/nigeriaStates";
import SolarvyLoader from "../components/SolarvyLoader";
import PageSeo from "../components/PageSeo";
import MarketingNav from "../components/MarketingNav";
import { getSeoPage, seoProps } from "../seo/seoPages";

type QuickFormFieldErrors = Partial<
  Record<keyof QuickAssessmentFormData, string>
>;

const HOME_SEO = getSeoPage("/");

const HOME_FAQS: { question: string; answer: string }[] = [
  {
    question: "What is Solarvy?",
    answer:
      "Solarvy is an independent Nigerian energy decision platform. It helps homes and businesses assess their energy needs, compare solar and backup power options, connect with vetted installers and explore financing options through partners. Solarvy is not the direct installer, equipment retailer or lender.",
  },
  {
    question: "Is the Solarvy energy assessment free?",
    answer:
      "Yes. You can start a free energy assessment by answering a few questions about your property, appliances, electricity usage and generator spending.",
  },
  {
    question: "How accurate are the assessment results?",
    answer:
      "Assessment results are preliminary estimates. Final system specifications and installation costs require professional verification and a site survey.",
  },
  {
    question: "Does Solarvy install solar systems?",
    answer:
      "No. Solarvy helps you understand your project requirements and can facilitate introductions to vetted installation partners, subject to suitability and availability. System engineering, site survey and installation remain the responsibility of the selected professionals.",
  },
  {
    question: "Can I explore solar financing through Solarvy?",
    answer:
      "You can explore financing options offered by third-party partners. Availability, eligibility, rates and approval are determined by the financing providers, not by Solarvy.",
  },
  {
    question: "Who is Solarvy for?",
    answer:
      "Solarvy is for Nigerian homes, offices, hotels, schools and other businesses that want to understand their energy needs before choosing a solar or backup power system.",
  },
];

const HOME_FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: HOME_FAQS.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

function Home() {
  const navigate = useNavigate();
  const [isStartingAssessment, setIsStartingAssessment] = useState(false);
  const [startError, setStartError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<QuickFormFieldErrors>({});

  const [quickForm, setQuickForm] = useState<QuickAssessmentFormData>({
    propertyType: "",
    state: "",
    monthlyElectricityBill: "",
    powerSetup: "",
    mainObjective: "",
  });

  useEffect(() => {
    let cancelled = false;

    (async () => {
      const location = await resolveUserLocation();
      if (!location || cancelled) return;

      const isNigeria =
        location.countryCode === "NG" ||
        /nigeria/i.test(location.country || "");
      if (!isNigeria) return;

      const matchedState = matchNigeriaState(
        location.state,
        NIGERIA_STATE_LABELS,
      );
      if (!matchedState) return;

      setQuickForm((prev) => {
        if (prev.state) return prev;
        return { ...prev, state: matchedState };
      });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleQuickFormChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;
    const nextValue =
      name === "monthlyElectricityBill"
        ? formatIntegerWithCommas(value)
        : value;
    setQuickForm((prev) => ({ ...prev, [name]: nextValue }));
    setFieldErrors((prev) => {
      if (!prev[name as keyof QuickAssessmentFormData]) return prev;
      const next = { ...prev };
      delete next[name as keyof QuickAssessmentFormData];
      return next;
    });
    e.target.style.color = "#000";
  };

  const validateQuickForm = (): QuickFormFieldErrors => {
    const errors: QuickFormFieldErrors = {};
    if (!quickForm.propertyType.trim()) {
      errors.propertyType = "Please select a property type.";
    }
    if (!quickForm.state.trim()) {
      errors.state = "Please select a state.";
    }
    const billAmount = parseFormattedNumber(quickForm.monthlyElectricityBill);
    if (!quickForm.monthlyElectricityBill.trim()) {
      errors.monthlyElectricityBill =
        "Please enter your monthly electricity bill.";
    } else if (!Number.isFinite(billAmount) || billAmount <= 0) {
      errors.monthlyElectricityBill =
        "Please enter a monthly electricity bill greater than 0.";
    }
    if (!quickForm.powerSetup.trim()) {
      errors.powerSetup = "Please select your power setup.";
    }
    if (!quickForm.mainObjective.trim()) {
      errors.mainObjective = "Please select a main objective.";
    }
    return errors;
  };

  const handleStartAssessment = async () => {
    setStartError("");
    const errors = validateQuickForm();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setIsStartingAssessment(true);

    try {
      const formData = quickFormToAssessmentForm(quickForm);
      const draft = await createAssessmentDraft(formData);
      navigate(`/start-assessment?draft=${draft.id}`);
    } catch (error) {
      setStartError(
        error instanceof ApiError
          ? error.message
          : "Unable to start assessment. Please try again.",
      );
    } finally {
      setIsStartingAssessment(false);
    }
  };

  return (
    <div className="menu-div ">
      <PageSeo {...seoProps("/")} jsonLd={HOME_FAQ_JSON_LD} />
      <SolarvyLoader
        open={isStartingAssessment}
        message="Starting your assessment..."
      />
      <section className="solar-hero-section">
        <div className="solar-hero-overlay"></div>

        <div className="container-fluid solar-hero-wrapper">
          <MarketingNav expand="md" showBlog />

          <div className="row solar-main-row align-items-center">
            {/* LEFT SIDE */}
            <div className="col-12 col-lg-7">
              <div className="solar-left-area">
                {/* TITLE */}
                <h1 className="solar-main-title">{HOME_SEO.h1}</h1>

                {/* DESCRIPTION */}
                <p className="solar-main-desc">{HOME_SEO.intro}</p>

                {/* BUTTONS */}
                <div className="solar-action-group">
                  <button
                    className="solar-primary-btn"
                    onClick={() => navigate("/start-assessment")}
                  >
                    <span>Start Your Free Energy Assessment</span>

                    <img src={bttnarrow} alt="arrow" />
                  </button>

                  <a
                    href="#"
                    className="solar-sample-link"
                    onClick={() => navigate("/sample-results")}
                  >
                    See Sample Result
                  </a>
                </div>
              </div>
            </div>

            <div className="col-12 col-lg-5 mt-4 mt-lg-0">
              <div className="solar-form-column">
                <div className="solar-preview-card">
                  <h2 className="solar-preview-title">
                    Quick Assessment Preview
                  </h2>

                  <div className="row g-2 mb-2">
                    <div className="col">
                      <label className="quick-lable">Property Type</label>
                      <select
                        className={`form-select select-text${
                          fieldErrors.propertyType ? " is-invalid" : ""
                        }`}
                        name="propertyType"
                        value={quickForm.propertyType}
                        onChange={handleQuickFormChange}
                        aria-invalid={Boolean(fieldErrors.propertyType)}
                      >
                        <option value="" disabled hidden>
                          Select
                        </option>
                        <option value="Home">Home</option>
                        <option value="Hotel">Hotel</option>
                        <option value="Factory">Factory</option>
                        <option value="Commercial">Commercial Building</option>
                        <option value="Hospital">Hospital</option>
                        <option value="School">School</option>
                      </select>
                      {fieldErrors.propertyType && (
                        <p className="ass-field-error" role="alert">
                          {fieldErrors.propertyType}
                        </p>
                      )}
                    </div>
                    <div className="col">
                      <label className="quick-lable">State</label>
                      <select
                        className={`form-select select-text${
                          fieldErrors.state ? " is-invalid" : ""
                        }`}
                        name="state"
                        value={quickForm.state}
                        onChange={handleQuickFormChange}
                        aria-invalid={Boolean(fieldErrors.state)}
                      >
                        <option value="" disabled hidden>
                          Select
                        </option>
                        {NIGERIA_STATE_LABELS.map((label) => (
                          <option key={label} value={label}>
                            {label}
                          </option>
                        ))}
                      </select>
                      {fieldErrors.state && (
                        <p className="ass-field-error" role="alert">
                          {fieldErrors.state}
                        </p>
                      )}
                    </div>
                  </div>

                  <label className="quick-lable">
                    Monthly Electricity Bill (₦)
                  </label>
                  <input
                    type="text"
                    name="monthlyElectricityBill"
                    value={quickForm.monthlyElectricityBill}
                    onChange={handleQuickFormChange}
                    className={`form-control select-text${
                      fieldErrors.monthlyElectricityBill ? " is-invalid" : ""
                    } mb-2`}
                    placeholder="Enter"
                    inputMode="numeric"
                    aria-invalid={Boolean(fieldErrors.monthlyElectricityBill)}
                  />
                  {fieldErrors.monthlyElectricityBill && (
                    <p className="ass-field-error mb-2" role="alert">
                      {fieldErrors.monthlyElectricityBill}
                    </p>
                  )}

                  <div className="row g-2 mb-2">
                    <div className="col">
                      <label className="quick-lable">Power Setup</label>
                      <select
                        className={`form-select select-text${
                          fieldErrors.powerSetup ? " is-invalid" : ""
                        }`}
                        name="powerSetup"
                        value={quickForm.powerSetup}
                        onChange={handleQuickFormChange}
                        aria-invalid={Boolean(fieldErrors.powerSetup)}
                      >
                        <option value="" disabled hidden>
                          Select
                        </option>
                        <option value="Grid + Generator">
                          Grid + Generator
                        </option>
                        <option value="Grid Only">Grid Only</option>
                        <option value="Solar + Grid">Solar + Grid</option>
                      </select>
                      {fieldErrors.powerSetup && (
                        <p className="ass-field-error" role="alert">
                          {fieldErrors.powerSetup}
                        </p>
                      )}
                    </div>
                    <div className="col">
                      <label className="quick-lable">Main Objective</label>
                      <select
                        className={`form-select select-text${
                          fieldErrors.mainObjective ? " is-invalid" : ""
                        }`}
                        name="mainObjective"
                        value={quickForm.mainObjective}
                        onChange={handleQuickFormChange}
                        aria-invalid={Boolean(fieldErrors.mainObjective)}
                      >
                        <option value="" disabled hidden>
                          Select
                        </option>
                        <option value="Reduce Diesel Use">
                          Reduce Diesel Use
                        </option>
                        <option value="Reduce Electricity Bills">
                          Reduce Electricity Bills
                        </option>
                        <option value="Backup During Outages">
                          Backup During Outages
                        </option>
                      </select>
                      {fieldErrors.mainObjective && (
                        <p className="ass-field-error" role="alert">
                          {fieldErrors.mainObjective}
                        </p>
                      )}
                    </div>
                  </div>

                  {startError && (
                    <div className="alert alert-danger py-2 mb-2" role="alert">
                      {startError}
                    </div>
                  )}

                  <button
                    type="button"
                    className="custom-btn other-section d-flex align-items-center justify-content-between w-100"
                    onClick={handleStartAssessment}
                    disabled={isStartingAssessment}
                  >
                    {isStartingAssessment ? "Starting..." : "Start Assessment"}
                    <img src={bttnarrowhite} alt="arrow" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="how-it-works">
        <div className="text-center">
          <h2 className="head-nor">
            How Solarvy Works
          </h2>
          <p className="subtitle ">
            A simple energy decision workflow built around problem-solving, not
            just calculations.
          </p>

          <div className="row g-4">
            <div className="col-md-4">
              <div className="step text-center">
                <div className="icon-stack">
                  <img src={one} alt="step 1" className="badge-img" />
                  <img src={blur} alt="bg" className="blur-img" />
                  <img src={onee} alt="icon" className="main-icon" />
                </div>

                <h4 className="head-blue mt-3">Enter your energy data</h4>

                <p>
                  Use your electricity bill, standard appliances, or custom
                  equipment to estimate demand.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="step text-center">
                <div className="icon-stack">
                  <img src={two} alt="step 1" className="badge-img" />
                  <img src={blur} alt="bg" className="blur-img" />
                  <img src={twoo} alt="icon" className="main-icon" />
                </div>

                <h4 className="head-blue mt-3">
                  Solarvy analyses your energy profile
                </h4>

                <p>
                  Estimate solar size, battery storage, hybrid setup, and likely
                  value drivers.
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="step text-center">
                <div className="icon-stack">
                  <img src={three} alt="step 1" className="badge-img" />
                  <img src={blur} alt="bg" className="blur-img" />
                  <img src={threee} alt="icon" className="main-icon" />
                </div>

                <h4 className="head-blue mt-3">Get your recommendation</h4>

                <p>
                  View system sizing, savings, payback, downloadable report, and
                  next-step options.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="d-flex align-items-center bannar-see">
        <div className="container text-center mb-0">
          <h2 className="head-nor">See A Sample Energy Assessment</h2>

          <p className="subtitle mb-4">
            A simple energy decision workflow built around
            <br />
            problem-solving, not just calculations.
          </p>

          <div className="row g-3">
            <div className="col-md-6 d-flex">
              <div className="left-wrapper w-100">
                <div className="card-box d-flex justify-content-between align-items-center">
                  <span>Location</span>
                  <span className="text-muted text-color">Lagos, Nigeria</span>
                </div>

                <div className="card-box d-flex justify-content-between align-items-center">
                  <span>Property type</span>
                  <span className="text-muted text-color">Hotel</span>
                </div>

                <div className="card-box d-flex justify-content-between align-items-center">
                  <span>Objective</span>
                  <span className="text-muted text-color">
                    Reduce diesel use
                  </span>
                </div>

                <div className="card-box d-flex justify-content-between align-items-center">
                  <span>System type</span>
                  <span className="text-muted text-color">
                    Hybrid solar + battery
                  </span>
                </div>
              </div>
            </div>

            <div className="col-md-6 ">
              <div className="row g-3 w-100 h-100">
                <div className="col-6 d-flex">
                  <div className="card-boxs text-center w-100">
                    <small>
                      <img src={enery} alt="icon" className="graph-image" />
                      Solar PV
                    </small>
                    <h3 className="sample-card-value">28 kWp</h3>
                    <p>Indicative size</p>
                  </div>
                </div>

                <div className="col-6 d-flex">
                  <div className="card-boxs text-center w-100">
                    <small>
                      <img src={enery} alt="icon" className="graph-image" />
                      Battery
                    </small>
                    <h3 className="sample-card-value">40 kWh</h3>
                    <p>Backup storage</p>
                  </div>
                </div>

                <div className="col-6 d-flex">
                  <div className="card-boxs text-center w-100">
                    <small>
                      <img src={enery} alt="icon" className="graph-image" />
                      Annual savings
                    </small>
                    <h3 className="sample-card-value">NGN 7.8m</h3>
                    <p>Indicative</p>
                  </div>
                </div>

                <div className="col-6 d-flex">
                  <div className="card-boxs text-center w-100">
                    <small>
                      <img src={enery} alt="icon" className="graph-image" />
                      Payback
                    </small>
                    <h3 className="sample-card-value">4.2 yrs</h3>
                    <p>Simple payback</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="usecase-section">
        <div className="container-fluid">
          <h2 className="head-nor">Built for real use cases</h2>

          <div className="row g-4">
            <div className="col-lg-4 col-md-6">
              <div className="usecase-card">
                <img src={link} alt="" className="boxs-img" loading="lazy" />

                <div className="p-4">
                  <h4 className="head-blue-left">Homes</h4>
                  <p className="sub-left">
                    Backup planning, appliance-based load estimation, and
                    residential system sizing.
                  </p>
                </div>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="usecase-card">
                <img src={linkone} alt="" className="boxs-img" loading="lazy" />

                <div className="p-4">
                  <h4 className="head-blue-left">Hospitals</h4>
                  <p className="sub-left">
                    Critical load planning, resilience, and structured backup
                    recommendations.
                  </p>
                </div>
              </div>
            </div>

            <div className="col-lg-4 col-md-6">
              <div className="usecase-card">
                <img src={linktwo} alt="" className="boxs-img" loading="lazy" />

                <div className="p-4">
                  <h4 className="head-blue-left">Factories</h4>
                  <p className="sub-left">
                    Commercial and industrial energy sizing for larger, more
                    valuable projects.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home-seo-section">
        <div className="container">
          <div className="row g-4">
            <div className="col-md-6">
              <div className="home-seo-card">
                <h2 className="home-seo-heading">Understand Your Energy Needs</h2>
                <p>
                  Share your property type, location, electricity bill,
                  appliances and generator spending. Solarvy turns these inputs
                  into an indicative view of your energy demand and where your
                  energy money currently goes.
                </p>
                <Link className="home-seo-link" to="/start-assessment">
                  Start your free energy assessment
                </Link>
              </div>
            </div>
            <div className="col-md-6">
              <div className="home-seo-card">
                <h2 className="home-seo-heading">
                  Compare Solar, Battery and Backup Power Options
                </h2>
                <p>
                  See indicative solar, inverter and battery sizes for your
                  property, alongside estimated costs and potential savings
                  compared with relying on a generator or the grid alone.
                  Results are preliminary estimates that need professional
                  verification and a site survey.
                </p>
                <Link className="home-seo-link" to="/sample-results">
                  See a sample assessment result
                </Link>
              </div>
            </div>
            <div className="col-md-6">
              <div className="home-seo-card">
                <h2 className="home-seo-heading">
                  Connect With Vetted Solar Installers
                </h2>
                <p>
                  Once you understand your requirements, Solarvy can facilitate
                  introductions to vetted installation partners, subject to
                  suitability and availability. Solarvy does not install systems
                  itself.
                </p>
                <Link className="home-seo-link" to="/matched-installers">
                  Learn about vetted solar installers
                </Link>
              </div>
            </div>
            <div className="col-md-6">
              <div className="home-seo-card">
                <h2 className="home-seo-heading">
                  Explore Solar Financing Options
                </h2>
                <p>
                  If you prefer to spread the cost, you can explore financing
                  options offered by third-party partners. Availability,
                  eligibility, rates and approval are determined by the
                  financing providers.
                </p>
                <Link className="home-seo-link" to="/start-assessment">
                  Start with an assessment
                </Link>
              </div>
            </div>
          </div>
          <p className="home-seo-howlink">
            New to Solarvy? See{" "}
            <Link to="/how-it-works">how Solarvy works</Link> from assessment to
            installation.
          </p>
        </div>
      </section>

      <section className="home-faq-section">
        <div className="container">
          <h2 className="head-nor">Frequently Asked Questions</h2>
          <div className="home-faq-list">
            {HOME_FAQS.map((faq) => (
              <details key={faq.question} className="home-faq-item">
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="hero-section">
          <div className="overlay-wrapper">
            <div className="overlay-card">
              <div>
                <h2 className="overlay-card-title">
                  Start With A Simple Assessment
                </h2>

                <p>
                  Estimate the solar, battery, and hybrid system suited to your
                  building, then download a structured report or request
                  installer quotes.
                </p>

                <div className="overlay-cta-group">
                  <button
                    type="button"
                    className="custom-btn other-section strst"
                    onClick={() => navigate("/start-assessment")}
                  >
                    {" "}
                    Start Assessment
                    <img src={bttnarrowhite} alt="arrow" />
                  </button>

                  <a
                    href="#"
                    className="see-link"
                    onClick={() => navigate("/sample-results")}
                  >
                    See Sample Result
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
