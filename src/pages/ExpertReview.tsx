import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import sunone from "../assets/images/icon/sun.svg";
import sunthree from "../assets/images/icon/sun1.svg";
import { CheckCircle2 } from "lucide-react";
import { apiPostFormData, ApiError } from "../lib/api";
import {
  loadSavedContact,
  phoneLocalFromE164,
  saveSavedContact,
} from "../lib/savedContact";
import PageSeo from "../components/PageSeo";
import SeoContentBlock, {
  type SeoContentSection,
} from "../components/SeoContentBlock";
import { getSeoPage, seoProps } from "../seo/seoPages";
import MarketingNav from "../components/MarketingNav";
import Breadcrumbs from "../components/Breadcrumbs";
import FeedbackToast from "../components/FeedbackToast";
import { useAuth } from "../context/AuthContext";
import { useFeedbackToast } from "../hooks/useFeedbackToast";
import {
  detectUserLocation,
  formatCityState,
} from "../lib/geolocation";
import { ensureTrackingSession } from "../lib/visitorTracking";
import type { AssessmentResults } from "../types/assessment";

const EXPERT_REVIEW_SEO = getSeoPage("/expert-review");

const EXPERT_REVIEW_SEO_SECTIONS: SeoContentSection[] = [
  {
    heading: "What an Expert Review Covers",
    body: (
      <p>
        A review looks at the assumptions behind a proposed system, such as
        load estimates, solar capacity, inverter and battery sizing, and how the
        quoted cost relates to what is being offered. The scope depends on the
        review service currently available.
      </p>
    ),
  },
  {
    heading: "Understanding System Components",
    body: (
      <p>
        Solar panels, inverters, batteries and mounting each affect cost and
        performance. Understanding what each component does helps you judge
        whether a proposal fits your needs.
      </p>
    ),
  },
  {
    heading: "Comparing Quotations",
    body: (
      <p>
        Quotes can differ in system size, equipment brands, warranties and what
        is included. Comparing like-for-like helps you avoid choosing on price
        alone.
      </p>
    ),
    link: { to: "/matched-installers", label: "Connect with vetted installers" },
  },
  {
    heading: "Common Quote Mistakes",
    body: (
      <p>
        Watch for undersized or oversized systems, unclear battery capacity,
        missing items such as installation or protection equipment, and
        assumptions that do not match your actual usage.
      </p>
    ),
    link: { to: "/start-assessment", label: "Estimate your needs first" },
  },
  {
    heading: "Requesting a Review",
    body: (
      <p>
        Share your quote or project details using the form above. Reviews are
        subject to the service currently available.
      </p>
    ),
  },
];

type InstallerMatch = NonNullable<
  AssessmentResults["installerMatches"]
>[number];

type ExpertReviewLocationState = {
  from?: "assessment-result" | "matched-installers";
  installer?: InstallerMatch;
};

function ExpertReview() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const assessmentId = searchParams.get("assessment")?.trim() || "";
  const locationState = location.state as ExpertReviewLocationState | null;
  const fromPage = locationState?.from;
  const installerFromState = locationState?.installer;
  const selectedInstallerName =
    installerFromState?.installerName?.trim() || "";
  const matchPct = installerFromState?.matchPct ?? null;
  const coverage = installerFromState?.coverage?.trim() || null;
  const bestSuitedFor = installerFromState?.bestSuitedFor?.trim() || null;
  const matchTier = installerFromState?.matchTier?.trim() || null;
  const matchScoreLabel =
    typeof matchPct === "number" && Number.isFinite(matchPct)
      ? `Match score: ${Math.round(matchPct)}/100`
      : null;
  const backLabel =
    fromPage === "assessment-result"
      ? "Back to Assessment Results"
      : "Back to installers";
  const backPath =
    fromPage === "assessment-result"
      ? assessmentId
        ? `/assessment-result?assessment=${encodeURIComponent(assessmentId)}`
        : "/assessment-result"
      : assessmentId
        ? `/matched-installers?assessment=${encodeURIComponent(assessmentId)}`
        : "/matched-installers";
  const [fileName, setFileName] = useState("No file chosen");
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const locationTouched = useRef(false);
  const { user } = useAuth();
  const { toast, showSuccess, clearToast } = useFeedbackToast();

  const [formData, setFormData] = useState(() => {
    const saved = loadSavedContact();
    return {
      fullName: saved?.fullName || "",
      phoneNumber: saved?.phoneNumber || "",
      email: saved?.email || "",
      projectLocation: "",
      reviewType: "",
      additionalNotes: "",
    };
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    const saved = loadSavedContact();
    const authPhone = phoneLocalFromE164(user?.phoneE164);
    setFormData((prev) => ({
      ...prev,
      fullName:
        prev.fullName ||
        user?.fullName?.trim() ||
        saved?.fullName ||
        "",
      phoneNumber:
        prev.phoneNumber ||
        authPhone ||
        saved?.phoneNumber ||
        "",
      email:
        prev.email ||
        user?.email?.trim() ||
        saved?.email ||
        "",
    }));
  }, [user]);


  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;
    if (name === "projectLocation") {
      locationTouched.current = true;
    }
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setAttachmentFile(e.target.files[0]);
      setFileName(e.target.files[0].name);
    } else {
      setAttachmentFile(null);
      setFileName("No file chosen");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitError("");

    try {
      const payload = new FormData();
      payload.append("fullName", formData.fullName);
      payload.append("phoneNumber", formData.phoneNumber);
      payload.append("email", formData.email);
      payload.append("projectLocation", formData.projectLocation);
      payload.append("reviewType", formData.reviewType);
      payload.append("additionalNotes", formData.additionalNotes);
      if (assessmentId) {
        payload.append("assessmentId", assessmentId);
      }
      if (selectedInstallerName && installerFromState) {
        payload.append("installerName", selectedInstallerName);
        payload.append(
          "installerSnapshot",
          JSON.stringify({
            installerName: installerFromState.installerName,
            cardNumber: installerFromState.cardNumber ?? null,
            matchPct: installerFromState.matchPct ?? null,
            matchTier: installerFromState.matchTier ?? null,
            bestSuitedFor: installerFromState.bestSuitedFor ?? null,
            coverage: installerFromState.coverage ?? null,
            strengths: installerFromState.strengths ?? null,
            pricing: installerFromState.pricing ?? null,
            response: installerFromState.response ?? null,
          }),
        );
      }
      if (attachmentFile) {
        payload.append("attachment", attachmentFile);
      }

      await apiPostFormData("/expert-review", payload);
      saveSavedContact({
        fullName: formData.fullName,
        phoneNumber: formData.phoneNumber,
        email: formData.email,
      });
      showSuccess(
        "Your expert review request was submitted successfully.",
      );
      window.setTimeout(() => {
        navigate(
          assessmentId
            ? `/matched-installers?assessment=${encodeURIComponent(assessmentId)}`
            : "/matched-installers",
        );
      }, 1500);
    } catch (error) {
      setSubmitError(
        error instanceof ApiError
          ? error.message
          : "Unable to submit request. Please try again.",
      );
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const location = await detectUserLocation();
      if (!location || cancelled) return;

      if (!locationTouched.current) {
        const formatted = formatCityState(location);
        if (formatted) {
          setFormData((prev) =>
            prev.projectLocation ? prev : { ...prev, projectLocation: formatted },
          );
        }
      }

      void ensureTrackingSession({
        city: location.city,
        region: location.state,
        country: location.country,
      }).catch(() => {});
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 50) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);


  return (
    <div>
      <PageSeo {...seoProps("/expert-review")} />
      <FeedbackToast toast={toast} onClose={clearToast} />
      <div className="full-body-color">
        <section className="hero d-flex align-items-center ass-bannr py-4">
          <div className="overlay"></div>

          <div className="container-fluid px-lg-4 px-3 position-relative z-1 menu-div ass-div">
            <div className="row align-items-start text-divs gx-3 gx-lg-4">
              <MarketingNav />
              <div className="nav-bottom-section row align-items-center">
                <div className="col-12 col-lg-12 text-white ">
                  <h1 className="bannr-text start-assesement-banner-text display-5 ass-page ">
                    {selectedInstallerName
                      ? `Expert Review for ${selectedInstallerName}`
                      : EXPERT_REVIEW_SEO.h1}
                  </h1>

                  <p className="bannr-text-s text-light mt-2 mb-5 ass-page-two">
                    {selectedInstallerName
                      ? `Upload your quote or project details related to ${selectedInstallerName} for an independent technical review by Solarvy engineers.`
                      : EXPERT_REVIEW_SEO.intro}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="container-fluid px-lg-4 py-4">
          <Breadcrumbs />
          <div className="row g-4 align-items-start">
            <div className="col-lg-8">
              <form id="expert-review-form" onSubmit={handleSubmit}>
                <div className="p-4 shadow-sm rounded-4 ass-first">
                  {selectedInstallerName ? (
                    <div className="d-flex align-items-start gap-3 mb-4 rounded-3 installer-highlight-box">
                      <div className="flex-grow-1">
                        <h5 className="fw-bold mb-2 heading-ass mb-3">
                          {selectedInstallerName}
                        </h5>
                        <div className="d-flex flex-wrap gap-2">
                          {matchScoreLabel && (
                            <span className="badge bg-success ri-match-badge">
                              {matchScoreLabel}
                            </span>
                          )}
                          {coverage && (
                            <span className="badge bg-secondary ri-match-badge">
                              {coverage}
                            </span>
                          )}
                          {bestSuitedFor && (
                            <span className="badge bg-secondary ri-match-badge">
                              {bestSuitedFor}
                            </span>
                          )}
                          {matchTier && (
                            <span className="badge bg-secondary ri-match-badge">
                              {matchTier}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : null}
                  <div className="d-flex align-items-center mb-3">
                    <div className="step-box me-3">1</div>
                    <div>
                      <h5 className="fw-bold mb-1 heading-ass">
                        Contact Information
                      </h5>
                      <p className="text-muted small mb-0 para-ass">
                        How should we reach you with the review results?
                      </p>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label ass-field-label">
                        FULL NAME
                      </label>
                      <input
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        className="form-control ass-field-control"
                        placeholder="Your full name"
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label ass-field-label">
                        PHONE NUMBER
                      </label>
                      <input
                        type="tel"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        className="form-control ass-field-control"
                        placeholder="+234..."
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label ass-field-label">
                        EMAIL ADDRESS
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        className="form-control ass-field-control"
                        placeholder="name@email.com"
                        required
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label ass-field-label">
                        PROJECT LOCATION
                      </label>
                      <input
                        type="text"
                        name="projectLocation"
                        value={formData.projectLocation}
                        onChange={handleChange}
                        className="form-control ass-field-control"
                        placeholder="City / State"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 shadow-sm rounded-4 ass-first mt-3">
                  <div className="d-flex align-items-center mb-3">
                    <div className="step-box me-3 expert-review-step-box">
                      2
                    </div>
                    <div>
                      <h5 className="fw-bold mb-1 heading-ass">
                        Review Details
                      </h5>
                      <p className="text-muted small mb-0 para-ass">
                        What would you like our experts to review?
                      </p>
                    </div>
                  </div>

                  <div className="row g-3">
                    <div className="col-12">
                      <label className="form-label ass-field-label">
                        UPLOAD INSTALLER QUOTE (OPTIONAL)
                      </label>
                      <div className="position-relative">
                        <input
                          type="file"
                          onChange={handleFileChange}
                          className="form-control ass-field-control"
                          accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                        />
                        <p className="text-muted small mb-0 para-ass d-block mt-1">
                          PDF, image, or document
                        </p>
                      </div>
                    </div>

                    <div className="col-12">
                      <label className="form-label ass-field-label">
                        WHAT WOULD YOU LIKE REVIEWED?
                      </label>
                      <select
                        name="reviewType"
                        value={formData.reviewType}
                        onChange={handleChange}
                        className="form-select ass-field-control"
                        required
                      >
                        <option value="">Select review type</option>
                        <option value="system-size">
                          System size recommendation
                        </option>
                        <option value="battery-sizing">Battery sizing</option>
                        <option value="installation-cost">
                          Total installation cost
                        </option>
                        <option value="payback-estimate">
                          Payback estimate
                        </option>
                        <option value="full-review">
                          Full technical review
                        </option>
                      </select>
                    </div>

                    <div className="col-12">
                      <label className="form-label ass-field-label">
                        ADDITIONAL NOTES (OPTIONAL)
                      </label>
                      <textarea
                        name="additionalNotes"
                        value={formData.additionalNotes}
                        onChange={handleChange}
                        className="form-control ass-field-control"
                        rows={5}
                        placeholder="Example: I received a quote and want confirmation before proceeding"
                      ></textarea>
                    </div>
                  </div>
                </div>

                {submitError && (
                  <div className="alert alert-danger mt-3" role="alert">
                    {submitError}
                  </div>
                )}

                <div className="d-none d-lg-flex gap-3 flex-wrap mt-3 mb-4">
                  <button
                    type="submit"
                    className="btn-primary-custom calu"
                    disabled={isSubmitting}
                  >
                    <span className="icon-sun">
                      <img src={sunone} alt="icon" />
                    </span>
                    <span>Request Expert Review</span>
                    <span className="arrows">
                      <img src={sunthree} alt="icon" />
                    </span>
                  </button>
                </div>
              </form>
            </div>

            <div className="col-lg-4">
              <div className="p-4 rounded-4 shadow-sm right-panel assts-right  mt-3 mt-md-0">
                <h5 className="fw-bold mb-1 heading-ass">
                  What You'll Receive
                </h5>
                <p className="text-muted small mb-0 para-ass">
                  After review, our engineers will provide:
                </p>

                <ul className="review-benefits-list">
                  <li className="review-benefit-item">
                    <CheckCircle2
                      size={18}
                      className="text-success me-2"
                      strokeWidth={2.5}
                    />
                    <span>Independent system sizing validation</span>
                  </li>
                  <li className="review-benefit-item">
                    <CheckCircle2
                      size={18}
                      className="text-success me-2"
                      strokeWidth={2.5}
                    />
                    <span>Battery configuration check</span>
                  </li>
                  <li className="review-benefit-item">
                    <CheckCircle2
                      size={18}
                      className="text-success me-2"
                      strokeWidth={2.5}
                    />
                    <span>Cost comparison against expected range</span>
                  </li>
                  <li className="review-benefit-item">
                    <CheckCircle2
                      size={18}
                      className="text-success me-2"
                      strokeWidth={2.5}
                    />
                    <span>Savings and payback confirmation</span>
                  </li>
                  <li className="review-benefit-item">
                    <CheckCircle2
                      size={18}
                      className="text-success me-2"
                      strokeWidth={2.5}
                    />
                    <span>Technical recommendations before installation</span>
                  </li>
                </ul>

                <div className="summary-box mt-3">
                  <div className="live-header">
                    <span className="dot"></span>
                    <span className="live-text">Expert review</span>
                  </div>

                  <p className="summary-desc">
                    Your information is used only for preparing your independent
                    assessment. We typically respond within 24-48 hours.
                  </p>
                </div>

                <div className="ri-aside-back mt-3">
                  <button
                    type="button"
                    className="ass-result-forward-back"
                    onClick={() =>
                      navigate(
                        backPath,
                        fromPage === "assessment-result"
                          ? undefined
                          : { state: { from: "expert-review" } },
                      )
                    }
                  >
                    <i className="bi bi-arrow-left" aria-hidden />
                    <span>{backLabel}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="d-lg-none  px-1 mb-3">
            <button
              type="submit"
              form="expert-review-form"
              className="btn-primary-custom calu"
            >
              <span className="icon-sun">
                <img src={sunone} alt="" />
              </span>
              <span>Request Expert Review</span>
              <span className="arrows">
                <img src={sunthree} alt="" />
              </span>
            </button>
          </div>
        </section>

        <section className="container-fluid px-lg-4 pb-4">
          <SeoContentBlock
            sections={EXPERT_REVIEW_SEO_SECTIONS}
            cta={{ label: "Request a Review", href: "#expert-review-form" }}
          />
        </section>
      </div>
    </div>
  );
}

export default ExpertReview;
