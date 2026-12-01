import { useEffect } from "react";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { initRealtimePublishingSync } from "@/services/firebaseService";
import LoginScreen from "@/components/LoginScreen";
import Navbar from "@/components/Navbar";
import Index from "./pages/Index";
import Preview from "./pages/Preview";
import YouTubeAssist from "./pages/YouTubeAssist";
import XAssist from "./pages/XAssist";
import LinkedInAssist from "./pages/LinkedInAssist";
import InstagramAssist from "./pages/InstagramAssist";
import ContentRepurposing from "./pages/tools/ContentRepurposing";
import VoiceToPost from "./pages/tools/VoiceToPost";
import CarouselMaker from "./pages/tools/CarouselMaker";
import ContentManagement from "./pages/tools/ContentManagement";
import SchedulingCalendar from "./pages/tools/SchedulingCalendar";
import EvergreenRecycle from "./pages/tools/EvergreenRecycle";
import ScheduleFirstComment from "./pages/tools/ScheduleFirstComment";
import BrandVoiceVault from "./pages/tools/BrandVoiceVault";
import TeamApprovals from "./pages/tools/TeamApprovals";
import AnalyticsLinks from "./pages/tools/AnalyticsLinks";
import UnifiedInbox from "./pages/tools/UnifiedInbox";
import ClientApprovalPortal from "./pages/ClientApprovalPortal";
import ContentCalendarLanding from "./pages/ContentCalendarLanding";
import PinterestAssist from "./pages/PinterestAssist";
import RedditAssist from "./pages/RedditAssist";
import Pricing from "./pages/Pricing";
import Settings from "./pages/Settings";
import Docs from "./pages/Docs";
import SchedulePage from "./pages/SchedulePage";
import WorkspaceHub from "./pages/WorkspaceHub";
import PlatformConnectPage from "./pages/PlatformConnectPage";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const AuthWrapper = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  useEffect(() => {
    return initRealtimePublishingSync();
  }, []);

  const isProtectedRoute =
    location.pathname.startsWith('/tools') ||
    location.pathname.startsWith('/connect') ||
    location.pathname === '/workspace' ||
    location.pathname === '/apps';
  const isSchedulingCalendar = location.pathname === '/tools/scheduling-calendar';

  if (isProtectedRoute && !isAuthenticated) {
    if (isSchedulingCalendar) {
      return <ContentCalendarLanding />;
    }
    return (
      <>
        <Navbar />
        <LoginScreen />
      </>
    );
  }

  return <>{children}</>;
};

const App = () => (
  <ErrorBoundary>
    <ThemeProvider defaultTheme="light" storageKey="brandpilot-theme">
      <AuthProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <AuthWrapper>
                <Routes>
                  <Route path="/" element={<Index />} />
                  <Route path="/preview" element={<Preview />} />
                  <Route path="/login" element={<><Navbar /><LoginScreen initialMode="signin" /></>} />
                  <Route path="/create-account" element={<><Navbar /><LoginScreen initialMode="signup" /></>} />
                  <Route path="/signup" element={<><Navbar /><LoginScreen initialMode="signup" /></>} />
                  <Route path="/sign-in" element={<><Navbar /><LoginScreen initialMode="signin" /></>} />
                  <Route path="/youtube-assist" element={<YouTubeAssist />} />
                  <Route path="/x-assist" element={<XAssist />} />
                  <Route path="/linkedin-assist" element={<LinkedInAssist />} />
                  <Route path="/instagram-assist" element={<InstagramAssist />} />
                  <Route path="/tools/content-repurposing" element={<ContentRepurposing />} />
                  <Route path="/tools/voice-to-post" element={<VoiceToPost />} />
                  <Route path="/tools/carousel-maker" element={<CarouselMaker />} />
                  <Route path="/tools/content-management" element={<ContentManagement />} />
                  <Route path="/tools/scheduling-calendar" element={<SchedulingCalendar />} />
                  <Route path="/tools/evergreen-recycle" element={<EvergreenRecycle />} />
                  <Route path="/tools/schedule-first-comment" element={<ScheduleFirstComment />} />
                  <Route path="/tools/brand-voice" element={<BrandVoiceVault />} />
                  <Route path="/tools/team-approvals" element={<TeamApprovals />} />
                  <Route path="/tools/analytics-links" element={<AnalyticsLinks />} />
                  <Route path="/tools/unified-inbox" element={<UnifiedInbox />} />
                  <Route path="/approve/:token" element={<ClientApprovalPortal />} />
                  <Route path="/schedule-first-comment" element={<ScheduleFirstComment />} />
                  <Route path="/content-calendar" element={<><Navbar /><ContentCalendarLanding /></>} />
                  <Route path="/pinterest-assist" element={<PinterestAssist />} />
                  <Route path="/reddit-assist" element={<RedditAssist />} />
                  <Route path="/schedule" element={<SchedulePage />} />
                  <Route path="/workspace" element={<WorkspaceHub />} />
                  <Route path="/apps" element={<WorkspaceHub />} />
                  <Route path="/connect" element={<PlatformConnectPage />} />
                  <Route path="/connect/:platform" element={<PlatformConnectPage />} />
                  <Route path="/pricing" element={<Pricing />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="/docs" element={<Docs />} />
                  <Route path="/docs/scheduling" element={<Docs />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AuthWrapper>
            </BrowserRouter>
          </TooltipProvider>
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  </ErrorBoundary>
);

export default App;
