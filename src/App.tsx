import { useEffect } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
  useLocation,
  useParams,
} from "react-router-dom";
import "./App.css";
import "./css/ass.css";
import "./css/ass-result.css";
import "./css/howitwork.css";
import "./css/sample.css";
import "./css/WhoItsFor.css";
import "./css/MatchedInstallers.css";
import "./css/solarvy-feedback.css";
import "./css/finance.css";
import "./css/static-pages.css";

import Footer from "./components/Footer.tsx";
import ScrollToTop from "./components/ScrollToTop.tsx";
import Home from "./pages/Home.tsx";
import Assesement from "./pages/Assesement.tsx";
import AssesementResult from "./pages/AssessmentResult.tsx";
import HowItWorks from "./pages/HowItWorks.tsx";
import SampleResults from "./pages/SampleResults.tsx";
import WhoItsFor from "./pages/WhoItsFor.tsx";
import MatchedInstallers from "./pages/MatchedInstallers.tsx";
import ExpertReview from "./pages/ExpertReview.tsx";
import RequestIntro from "./pages/RequestIntro.tsx";
import ExploreFinancing from "./pages/ExploreFinancing.tsx";
import FinancingOptions from "./pages/FinancingOptions.tsx";
import FinancingPartners from "./pages/FinancingPartners.tsx";
import FinancingEnquiry from "./pages/FinancingEnquiry.tsx";
import FinancingStatus from "./pages/FinancingStatus.tsx";
import SolarFinancing from "./pages/SolarFinancing.tsx";
import BlogList from "./pages/BlogList.tsx";
import BlogDetail from "./pages/BlogDetail.tsx";
import About from "./pages/About.tsx";
import Contact from "./pages/Contact.tsx";
import TermsOfUse from "./pages/TermsOfUse.tsx";
import PrivacyPolicy from "./pages/PrivacyPolicy.tsx";
import CookiePolicy from "./pages/CookiePolicy.tsx";
import AdminLogin from "./pages/AdminLogin.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import AdminUsers from "./pages/AdminUsers.tsx";
import AdminUserDetail from "./pages/AdminUserDetail.tsx";
import AdminAssessmentDetail from "./pages/AdminAssessmentDetail.tsx";
import AdminAssessmentResults from "./pages/AdminAssessmentResults.tsx";
import AdminFinancingDetail from "./pages/AdminFinancingDetail.tsx";
import AdminRequestIntroDetail from "./pages/AdminRequestIntroDetail.tsx";
import AdminExpertReviewDetail from "./pages/AdminExpertReviewDetail.tsx";
import AdminAssessments from "./pages/AdminAssessments.tsx";
import AdminFinancing from "./pages/AdminFinancing.tsx";
import AdminLeads from "./pages/AdminLeads.tsx";
import AdminExcelTemplate from "./pages/AdminExcelTemplate.tsx";
import AdminBillInput from "./pages/AdminBillInput.tsx";
import AdminRecommendations from "./pages/AdminRecommendations.tsx";
import AdminChatbotPrompt from "./pages/AdminChatbotPrompt.tsx";
import AdminChatSessions from "./pages/AdminChatSessions.tsx";
import AdminFaqs from "./pages/AdminFaqs.tsx";
import AdminSiteContent from "./pages/AdminSiteContent.tsx";
import AdminBlogs from "./pages/AdminBlogs.tsx";
import AdminBlogEditor from "./pages/AdminBlogEditor.tsx";
import AdminBlogAnalytics from "./pages/AdminBlogAnalytics.tsx";
import AdminRoute from "./components/AdminRoute.tsx";
import AdminLayout from "./components/AdminLayout.tsx";
import AdminPermissionRoute from "./components/AdminPermissionRoute.tsx";
import AdminUsersRoles from "./pages/AdminUsersRoles.tsx";
import AdminDataManagement from "./pages/AdminDataManagement.tsx";
import VisitorTracker from "./components/VisitorTracker.tsx";
import CookieConsentBanner from "./components/CookieConsentBanner.tsx";
import ChatbotWidget from "./components/ChatbotWidget.tsx";
import { SHOW_CHATBOT_ICON } from "./lib/adminNav.ts";
import { AuthProvider } from "./context/AuthContext.tsx";
import { AssessmentDraftBridgeProvider } from "./contexts/AssessmentDraftBridge.tsx";
import Signup from "./pages/Signup.tsx";
import Login from "./pages/Login.tsx";
import Profile from "./pages/Profile.tsx";
import ProjectsPage from "./pages/ProjectsPage.tsx";
import FeatureGatedPage from "./components/FeatureGatedPage.tsx";
import {
  ENABLE_COOKIE_CONSENT,
  ENABLE_PROFILE_PAGE,
  ENABLE_PROJECTS_PAGE,
  ENABLE_SOLAR_FINANCING_PAGE,
} from "./lib/featureFlags.ts";
import { bootstrapGtmConsent } from "./lib/loadGtm.ts";
import "./css/admin/index.css";
import "./css/auth-pages.css";

function GtmConsentBootstrap() {
  useEffect(() => {
    bootstrapGtmConsent();
  }, []);
  return null;
}

function MainLayout() {
  return (
    <>
      <Outlet />
      <Footer />
    </>
  );
}

/** Preserve query string when redirecting misspelled assessment URLs. */
function RedirectWithSearch({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function RedirectVisitorToUser() {
  const { id } = useParams();
  return <Navigate to={`/admin/users/${id ?? ""}`} replace />;
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <AssessmentDraftBridgeProvider>
        <ScrollToTop />
        <GtmConsentBootstrap />
        <VisitorTracker />
        {ENABLE_COOKIE_CONSENT && <CookieConsentBanner />}
        {SHOW_CHATBOT_ICON && <ChatbotWidget />}
        <Routes>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
          <Route path="/admin" element={<AdminRoute />}>
            <Route element={<AdminLayout />}>
              <Route element={<AdminPermissionRoute />}>
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="users/:id" element={<AdminUserDetail />} />
                <Route
                  path="users/:id/assessments/:assessmentId"
                  element={<AdminAssessmentDetail />}
                />
                <Route
                  path="users/:id/assessments/:assessmentId/results"
                  element={<AdminAssessmentResults />}
                />
                <Route
                  path="users/:id/financing/:financingId"
                  element={<AdminFinancingDetail />}
                />
                <Route
                  path="users/:id/request-intros/:leadId"
                  element={<AdminRequestIntroDetail />}
                />
                <Route
                  path="users/:id/expert-reviews/:leadId"
                  element={<AdminExpertReviewDetail />}
                />
                <Route
                  path="visitors"
                  element={<Navigate to="/admin/users" replace />}
                />
                <Route path="visitors/:id" element={<RedirectVisitorToUser />} />
                <Route path="assessments" element={<AdminAssessments />} />
                <Route path="financing" element={<AdminFinancing />} />
                <Route path="leads" element={<AdminLeads />} />
                <Route path="excel-template" element={<AdminExcelTemplate />} />
                <Route path="bill-input" element={<AdminBillInput />} />
                <Route
                  path="recommendations"
                  element={<AdminRecommendations />}
                />
                <Route path="chatbot-prompt" element={<AdminChatbotPrompt />} />
                <Route path="faqs" element={<AdminFaqs />} />
                <Route
                  path="site-content/home"
                  element={<AdminSiteContent key="home" page="home" />}
                />
                <Route
                  path="site-content/assessment"
                  element={
                    <AdminSiteContent key="assessment" page="assessment" />
                  }
                />
                <Route
                  path="site-content/result"
                  element={<AdminSiteContent key="result" page="result" />}
                />
                <Route path="chat-sessions" element={<AdminChatSessions />} />
                <Route path="blogs" element={<AdminBlogs />} />
                <Route path="blogs/new" element={<AdminBlogEditor />} />
                <Route path="blogs/:id" element={<AdminBlogEditor />} />
                <Route path="blog-analytics" element={<AdminBlogAnalytics />} />
                <Route path="users-roles" element={<AdminUsersRoles />} />
                <Route
                  path="data-management"
                  element={<AdminDataManagement />}
                />
              </Route>
            </Route>
          </Route>

          <Route element={<MainLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/start-assessment" element={<Assesement />} />
            <Route path="/assessment-result" element={<AssesementResult />} />
            <Route
              path="/start-assesement"
              element={<RedirectWithSearch to="/start-assessment" />}
            />
            <Route
              path="/assesement-result"
              element={<RedirectWithSearch to="/assessment-result" />}
            />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/sample-results" element={<SampleResults />} />
            <Route path="/who-its-for" element={<WhoItsFor />} />
            <Route path="/matched-installers" element={<MatchedInstallers />} />
            <Route path="/expert-review" element={<ExpertReview />} />
            <Route path="/request-intro" element={<RequestIntro />} />
            <Route
              path="/solar-financing"
              element={
                ENABLE_SOLAR_FINANCING_PAGE ? (
                  <SolarFinancing />
                ) : (
                  <Navigate to="/" replace />
                )
              }
            />
            <Route path="/explore-financing" element={<ExploreFinancing />} />
            <Route path="/financing-options" element={<FinancingOptions />} />
            <Route path="/financing-partners" element={<FinancingPartners />} />
            <Route path="/financing-enquiry" element={<FinancingEnquiry />} />
            <Route path="/financing-status" element={<FinancingStatus />} />
            <Route path="/blog" element={<BlogList />} />
            <Route path="/blog/:slug" element={<BlogDetail />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route
              path="/profile"
              element={
                <FeatureGatedPage
                  enabled={ENABLE_PROFILE_PAGE}
                  upcomingTitle="Profile"
                  upcomingDescription="Your SolarVy profile will let you update your details, contact information, and photo in one place."
                  path="/profile"
                >
                  <Profile />
                </FeatureGatedPage>
              }
            />
            <Route
              path="/projects"
              element={
                <FeatureGatedPage
                  enabled={ENABLE_PROJECTS_PAGE}
                  upcomingTitle="Projects"
                  upcomingDescription="Your projects workspace will bring assessments, installer matches, quotes, and progress into one dashboard."
                  path="/projects"
                >
                  <ProjectsPage />
                </FeatureGatedPage>
              }
            />
            <Route
              path="/projects/:assessmentRef"
              element={
                <FeatureGatedPage
                  enabled={ENABLE_PROJECTS_PAGE}
                  upcomingTitle="Projects"
                  upcomingDescription="Your projects workspace will bring assessments, installer matches, quotes, and progress into one dashboard."
                  path="/projects"
                >
                  <ProjectsPage />
                </FeatureGatedPage>
              }
            />
            <Route path="/terms-of-use" element={<TermsOfUse />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route
              path="/cookie-policy"
              element={
                ENABLE_COOKIE_CONSENT ? (
                  <CookiePolicy />
                ) : (
                  <Navigate to="/privacy-policy" replace />
                )
              }
            />
          </Route>
        </Routes>
        </AssessmentDraftBridgeProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
