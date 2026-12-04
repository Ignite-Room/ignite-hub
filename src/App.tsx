import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./lib/auth-context";
import { isMailHost, mailAppUrl } from "./lib/mail-host";
import { ProtectedRoute, AdminRoute, PartnerRoute, LandingRoute } from "./components/ProtectedRoute";
import ScrollToTop from "./components/ScrollToTop";
import { Analytics } from "@vercel/analytics/react";
import { ToastProvider } from "./site/toast";
// New design (src/site): the member's campus-round dashboard and the HackArena
// admin workspace. The public HackArena pages keep their own design (src/hackarena).
const SiteHome = lazy(() => import("./site/home/Home"));
const MyRound = lazy(() => import("./site/hackarena/MyRound"));
const HAAdmin = lazy(() => import("./site/hackarena/HAAdmin"));
const SiteAdmin = lazy(() => import("./site/admin/SiteAdmin"));
const SiteLogin = lazy(() => import("./site/pages/Login"));
const SiteSignup = lazy(() => import("./site/pages/Signup"));
const SiteJoin = lazy(() => import("./site/pages/Join"));
const MemberApp = lazy(() => import("./site/member/MemberApp"));
const SiteLeaders = lazy(() => import("./site/pages/CampusLeaders"));
const SiteLeaderApply = lazy(() => import("./site/pages/CampusLeaders").then((m) => ({ default: m.CampusLeaderApply })));
const SiteEvents = lazy(() => import("./site/pages/Events"));
const SiteEventDetail = lazy(() => import("./site/pages/EventDetail"));
const SitePrograms = lazy(() => import("./site/pages/Programs"));
const SiteChapters = lazy(() => import("./site/pages/Chapters"));
const SiteChapter = lazy(() => import("./site/pages/Chapters").then((m) => ({ default: m.ChapterPage })));
const SiteFounders = lazy(() => import("./site/pages/Founders"));

// Existing site pages
// Old landing page (src/pages/Index.tsx) is kept for rollback; "/" now uses src/site/home.
import NotFound from "./pages/NotFound";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import CodeOfConduct from "./pages/CodeOfConduct";
import Disclaimer from "./pages/Disclaimer";
import Accessibility from "./pages/Accessibility";
import CookiePolicy from "./pages/CookiePolicy";
// Old PartnersPage replaced by /companies (src/site/pages/Companies.tsx).
import Team from "./pages/Team";
// Old ChapterDetailPage replaced by src/site/pages/Chapters.tsx.
import Blog from "./pages/Blog";
import Newsletter from "./pages/Newsletter";
import FAQs from "./pages/FAQs";
import Contact from "./pages/Contact";
import AppComingSoon from "./pages/AppComingSoon";
import CareersPage from "./pages/careers/CareersPage";
import RoleDetailPage from "./pages/careers/RoleDetailPage";
import ApplyPage from "./pages/careers/ApplyPage";
const CareersAdmin = lazy(() => import("./pages/admin/CareersAdmin"));
import ChallengePage from "./pages/careers/ChallengePage";
import InterviewPage from "./pages/careers/InterviewPage";
const MailCenter = lazy(() => import("./pages/admin/MailCenter"));
const MailboxAdmin = lazy(() => import("./pages/admin/MailboxAdmin"));
const MailConsole = lazy(() => import("./pages/admin/MailConsole"));

// Ignite Mail — staff webmail. Deliberately unlinked from every nav; /mail is
// reachable only by typing the URL, and the page tells crawlers to stay away.
const MailPage = lazy(() => import("./pages/mail/MailPage"));

// Ambassador platform pages
import ReferralLanding from "./pages/referral/ReferralLanding";
import LeaderboardPage from "./pages/leaderboard/LeaderboardPage";
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ProfilePage from "./pages/profile/ProfilePage";
import AccountPage from "./pages/profile/AccountPage";
const ExternalVerificationPage = lazy(() => import("./pages/admin/ExternalVerificationPage"));
const TaskBoardAdmin = lazy(() => import("./pages/admin/TaskBoardAdmin"));

// Events platform pages
// Old EventsListPage / EventDetailPage replaced by src/site/pages (EventDetail falls back to the old page for unpublished previews).
import EventRegisterPage from "./pages/events/EventRegisterPage";
import EventTicketPage from "./pages/events/EventTicketPage";
import OrganizerApplyPage from "./pages/events/OrganizerApplyPage";
import CollaboratorAcceptPage from "./pages/events/CollaboratorAcceptPage";
const OrganizerDashboardPage = lazy(() => import("./pages/events/organizer/OrganizerDashboardPage"));
const MyEventsPage = lazy(() => import("./pages/events/organizer/MyEventsPage"));
const OrganizationProfilePage = lazy(() => import("./pages/events/organizer/OrganizationProfilePage"));
const EventWizard = lazy(() => import("./pages/events/organizer/wizard/EventWizard"));
const EventOverviewPage = lazy(() => import("./pages/events/organizer/EventOverviewPage"));
const EventRoundsListPage = lazy(() => import("./pages/events/organizer/EventRoundsListPage"));
const EventSettingsPage = lazy(() => import("./pages/events/organizer/EventSettingsPage"));
const CommunicationsPage = lazy(() => import("./pages/events/organizer/CommunicationsPage"));
const AnalyticsPage = lazy(() => import("./pages/events/organizer/AnalyticsPage"));
const OrganizerRegistrationsPage = lazy(() => import("./pages/events/organizer/OrganizerRegistrationsPage"));
const OrganizerCheckinPage = lazy(() => import("./pages/events/organizer/OrganizerCheckinPage"));
const OrganizerRoundSubmissionsPage = lazy(() => import("./pages/events/organizer/OrganizerRoundSubmissionsPage"));
const EvaluatorsPage = lazy(() => import("./pages/events/organizer/EvaluatorsPage"));
import EvaluatorPortalPage from "./pages/evaluate/EvaluatorPortalPage";
const EarningsPage = lazy(() => import("./pages/events/organizer/EarningsPage"));
const PayoutSettingsPage = lazy(() => import("./pages/events/organizer/PayoutSettingsPage"));
import RoundSubmitPage from "./pages/events/RoundSubmitPage";
const EventsAdmin = lazy(() => import("./pages/admin/EventsAdmin"));
const AdminEventDetail = lazy(() => import("./pages/admin/AdminEventDetail"));
const AdminPayoutsPage = lazy(() => import("./pages/admin/AdminPayoutsPage"));
const AdminPayoutDetailPage = lazy(() => import("./pages/admin/AdminPayoutDetailPage"));

// HackArena – 2027 Edition (own dark-themed layout, lazy so the main site bundle doesn't grow)
const HackArenaHome = lazy(() => import("./hackarena/pages/HackArenaHome"));
const HackArenaApply = lazy(() => import("./hackarena/pages/HackArenaApply"));
const HackArenaRules = lazy(() => import("./hackarena/pages/HackArenaRules"));
const HackArenaCampus = lazy(() => import("./hackarena/pages/HackArenaCampus"));
const HackArenaFinalists = lazy(() => import("./hackarena/pages/HackArenaFinalists"));

const queryClient = new QueryClient();

/**
 * Everything served from mail.igniteroom.in.
 *
 * Deliberately tiny: the mail app, the mailbox admin, and a login page for people who
 * arrive here without a session. Anything else bounces to the inbox rather than falling
 * through to the marketing site, so this hostname is only ever mail.
 *
 * The main site's routes are not mounted here at all, which is the point — a different
 * origin, a different route table, and no accidental way to wander into the dashboard.
 */
const MailHostRoutes = () => (
  <Routes>
    {/* Not wrapped in ProtectedRoute: the mail app has its own sign-in page and must
        render it rather than bouncing to the site login. */}
    <Route path="/" element={<MailPage />} />
    <Route path="/admin" element={<AdminRoute><MailConsole /></AdminRoute>} />
    <Route path="/admin/mailboxes" element={<AdminRoute><MailboxAdmin /></AdminRoute>} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

/** Leaves the SPA entirely — the mail app is a different origin, not another route. */
function ExternalRedirect({ to }: { to: string }) {
  window.location.replace(to);
  return null;
}

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
    <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <Analytics />
        <BrowserRouter>
          <ToastProvider>
          <ScrollToTop />
          <Suspense fallback={
            <div className="min-h-screen bg-background flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            </div>
          }>
          {isMailHost() ? <MailHostRoutes /> : (
          <Routes>
            {/* ── Main Site ─────────────────────────────────────── */}
            <Route path="/" element={<LandingRoute><SiteHome /></LandingRoute>} />
            <Route path="/join-us" element={<SiteJoin />} />
            {/* For companies is hidden for now; the page is kept in src/site/pages/Companies.tsx. */}
            <Route path="/partners" element={<Navigate to="/" replace />} />
            <Route path="/companies" element={<Navigate to="/" replace />} />
            <Route path="/programs" element={<SitePrograms />} />
            <Route path="/chapters" element={<SiteChapters />} />
            <Route path="/founders-room" element={<SiteFounders />} />
            <Route path="/admin/site" element={<AdminRoute><SiteAdmin /></AdminRoute>} />
            <Route path="/admin/site/:view" element={<AdminRoute><SiteAdmin /></AdminRoute>} />
            <Route path="/team" element={<Team />} />
            <Route path="/chapters/:city" element={<SiteChapter />} />
            <Route path="/blog" element={<Blog />} />
            <Route path="/newsletter" element={<Newsletter />} />
            <Route path="/faqs" element={<FAQs />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
            <Route path="/terms-of-service" element={<TermsOfService />} />
            <Route path="/code-of-conduct" element={<CodeOfConduct />} />
            <Route path="/disclaimer" element={<Disclaimer />} />
            <Route path="/accessibility" element={<Accessibility />} />
            <Route path="/cookie-policy" element={<CookiePolicy />} />
            <Route path="/app" element={<AppComingSoon />} />

            {/* ── HackArena – 2027 Edition ───────────────────────── */}
            <Route path="/hackarena-2027" element={<HackArenaHome />} />
            <Route path="/hackarena-2027/apply" element={<HackArenaApply />} />
            <Route path="/hackarena-2027/rules" element={<HackArenaRules />} />
            <Route path="/hackarena-2027/campus/:slug" element={<HackArenaCampus />} />
            <Route path="/hackarena-2027/portal/*" element={<Navigate to="/app/hackarena" replace />} />
            {/* Anyone signed in tracks their HackArena campus round from their dashboard */}
            <Route path="/app/hackarena" element={<ProtectedRoute><MyRound /></ProtectedRoute>} />
            <Route path="/app/hackarena/:view" element={<ProtectedRoute><MyRound /></ProtectedRoute>} />
            <Route path="/admin/hackarena" element={<AdminRoute><HAAdmin /></AdminRoute>} />
            <Route path="/admin/hackarena/:view" element={<AdminRoute><HAAdmin /></AdminRoute>} />
            <Route path="/hackarena-2027/finalists" element={<HackArenaFinalists />} />
            <Route path="/hackarena2027" element={<Navigate to="/hackarena-2027" replace />} />
            <Route path="/hackarena" element={<Navigate to="/hackarena-2027" replace />} />
            <Route path="/careers" element={<CareersPage />} />
            <Route path="/careers/:slug" element={<RoleDetailPage />} />
            <Route path="/careers/:slug/apply" element={<ApplyPage />} />
            <Route path="/careers/challenge/:token" element={<ChallengePage />} />
            <Route path="/careers/interview/:token" element={<InterviewPage />} />

            {/* ── Events Platform ───────────────────────────────── */}
            <Route path="/events" element={<SiteEvents />} />
            <Route path="/events/organizers/apply" element={<OrganizerApplyPage />} />
            <Route path="/events/collaborator/accept" element={
              <ProtectedRoute><CollaboratorAcceptPage /></ProtectedRoute>
            } />
            <Route path="/events/organizer" element={
              <PartnerRoute><OrganizerDashboardPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/events" element={
              <PartnerRoute><MyEventsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/profile" element={
              <PartnerRoute><OrganizationProfilePage /></PartnerRoute>
            } />
            <Route path="/events/organizer/earnings" element={
              <PartnerRoute><EarningsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/payout-settings" element={
              <PartnerRoute><PayoutSettingsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/new" element={
              <PartnerRoute><EventWizard /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/edit" element={
              <PartnerRoute><EventWizard /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/registrations" element={
              <PartnerRoute><OrganizerRegistrationsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/checkin" element={
              <PartnerRoute><OrganizerCheckinPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/rounds/:roundId" element={
              <PartnerRoute><OrganizerRoundSubmissionsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/rounds/:roundId/evaluators" element={
              <PartnerRoute><EvaluatorsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/rounds" element={
              <PartnerRoute><EventRoundsListPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/communications" element={
              <PartnerRoute><CommunicationsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/analytics" element={
              <PartnerRoute><AnalyticsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id/settings" element={
              <PartnerRoute><EventSettingsPage /></PartnerRoute>
            } />
            <Route path="/events/organizer/:id" element={
              <PartnerRoute><EventOverviewPage /></PartnerRoute>
            } />
            <Route path="/evaluate" element={<EvaluatorPortalPage />} />
            <Route path="/events/ticket/:token/rounds/:roundId" element={<RoundSubmitPage />} />
            <Route path="/events/ticket/:token" element={<EventTicketPage />} />
            {/* Slug routes last — anything not matched above falls through here */}
            <Route path="/events/:slug/register" element={
              <ProtectedRoute><EventRegisterPage /></ProtectedRoute>
            } />
            <Route path="/events/:slug" element={<SiteEventDetail />} />

            {/* ── Ambassador Platform (all under /ambassador) ───── */}
            {/* Landing page */}
            {/* Campus Leaders (formerly Campus Ambassadors): /ambassador links keep working */}
            <Route path="/campus-leaders" element={<SiteLeaders />} />
            <Route path="/campus-leaders/apply" element={<SiteLeaderApply />} />
            <Route path="/ambassador" element={<Navigate to="/campus-leaders" replace />} />

            {/* Auth — one login for everyone; /ambassador/login is a legacy alias */}
            <Route path="/ambassador/login" element={<Navigate to="/login" replace />} />
            <Route path="/staff-login" element={<SiteLogin variant="staff" />} />
            <Route path="/ambassador/apply" element={<Navigate to="/campus-leaders/apply" replace />} />
            <Route path="/ambassador/signup" element={<Navigate to="/campus-leaders/apply" replace />} />
            <Route path="/ambassador/pending" element={<Navigate to="/campus-leaders/apply" replace />} />
            <Route path="/ambassador/forgot-password" element={<ForgotPasswordPage />} />

            {/* Protected ambassador pages */}
            <Route path="/ambassador/dashboard" element={<Navigate to="/home/tasks" replace />} />
            <Route path="/ambassador/profile" element={
              <ProtectedRoute><ProfilePage /></ProtectedRoute>
            } />

            {/* Admin */}
            <Route path="/ambassador/admin" element={
              <AdminRoute><AdminDashboard /></AdminRoute>
            } />
            <Route path="/ambassador/admin/external-verification" element={
              <AdminRoute><ExternalVerificationPage /></AdminRoute>
            } />
            <Route path="/ambassador/admin/tasks" element={
              <AdminRoute><TaskBoardAdmin /></AdminRoute>
            } />
            <Route path="/ambassador/admin/careers" element={
              <AdminRoute><CareersAdmin /></AdminRoute>
            } />
            <Route path="/ambassador/admin/events" element={
              <AdminRoute><EventsAdmin /></AdminRoute>
            } />
            <Route path="/ambassador/admin/events/:id" element={
              <AdminRoute><AdminEventDetail /></AdminRoute>
            } />
            <Route path="/ambassador/admin/payouts" element={
              <AdminRoute><AdminPayoutsPage /></AdminRoute>
            } />
            <Route path="/ambassador/admin/payouts/:organizerId" element={
              <AdminRoute><AdminPayoutDetailPage /></AdminRoute>
            } />
            <Route path="/ambassador/admin/mail" element={
              <AdminRoute><MailCenter /></AdminRoute>
            } />

            {/* Public pages */}
            <Route path="/ambassador/leaderboard" element={<LeaderboardPage />} />

            {/* Referral links — kept short intentionally for sharing */}
            <Route path="/ref/:code" element={<ReferralLanding />} />

            {/* General account access — works for anyone, not just ambassadors */}
            <Route path="/login" element={<SiteLogin />} />
            <Route path="/signup" element={<SiteSignup />} />
            {/* Signed-in member area (new design); the old HomePage is kept for rollback */}
            <Route path="/home" element={<ProtectedRoute><MemberApp /></ProtectedRoute>} />
            <Route path="/home/:view" element={<ProtectedRoute><MemberApp /></ProtectedRoute>} />
            <Route path="/account" element={
              <ProtectedRoute><AccountPage /></ProtectedRoute>
            } />

            {/* ── Ignite Mail lives on its own hostname ─────────── */}
            {/* Old paths bounce across so existing bookmarks keep working. Vercel also
                redirects these server-side; this is the in-app fallback for SPA navigation. */}
            <Route path="/mail" element={<ExternalRedirect to={mailAppUrl('/')} />} />
            <Route path="/ambassador/admin/mailboxes" element={<ExternalRedirect to={mailAppUrl('/admin')} />} />

            {/* Legacy redirects — in case bookmarks exist */}
            <Route path="/dashboard" element={<Navigate to="/ambassador/dashboard" replace />} />
            <Route path="/leaderboard" element={<Navigate to="/ambassador/leaderboard" replace />} />
            <Route path="/admin" element={<Navigate to="/ambassador/admin" replace />} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
          )}
          </Suspense>
          </ToastProvider>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
