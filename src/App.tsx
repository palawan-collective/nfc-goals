import { lazy, Suspense, useEffect, useLayoutEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { WorkspaceProvider } from "./merqato/WorkspaceContext";
import { APP_URL, GUEST_HOST, isGuestHost } from "./merqato/utils";

const MerqatoHome = lazy(() => import("./merqato/pages/MerqatoHome"));
const GuestPage = lazy(() => import("./merqato/pages/GuestPage"));
const DashboardPage = lazy(() => import("./merqato/pages/DashboardPage"));
const OnboardingPage = lazy(() => import("./merqato/pages/OnboardingPage"));
const BasicsPage = lazy(() => import("./merqato/pages/BasicsPage"));
const CayoCocoAccessPage = lazy(() => import("./merqato/pages/CayoCocoAccessPage"));
const MasterAdminPage = lazy(() => import("./merqato/pages/MasterAdminPage"));
const NotFound = lazy(() => import("./merqato/pages/NotFound"));

function RouteScrollReset() {
  const { pathname, search } = useLocation();
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search]);
  return null;
}

function SearchMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const host = isGuestHost() ? GUEST_HOST : "merqato.digital";
    const url = `https://${host}` + (pathname === "/" ? "/" : pathname.replace(/\/+$/, ""));
    const section = isGuestHost()
      ? "Guest experience"
      : pathname.startsWith("/dashboard")
        ? "Owner dashboard"
        : pathname === "/onboarding" || pathname === "/basics"
          ? "Get started"
          : pathname === "/cayo-coco" || pathname === "/cayococo"
            ? "Cayo Coco workspace"
            : pathname.startsWith("/g/")
              ? "Guest experience"
              : pathname === "/master-admin"
                ? "Platform administration"
                : "Your business, in your control";
    document.title = `MerQato One | ${section}`;
    const ogTitle = document.head.querySelector<HTMLMetaElement>('meta[property="og:title"]');
    if (ogTitle) ogTitle.content = document.title;
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = url;
    const social = document.head.querySelector<HTMLMetaElement>('meta[property="og:url"]');
    if (social) social.content = url;
  }, [pathname]);
  return null;
}

/** The QR address on its own names no business, so it leads to the platform. */
function ToPlatform() {
  useEffect(() => window.location.replace(APP_URL), []);
  return <div className="route-loading" role="status">Opening MerQato One…</div>;
}

function AppContent() {
  const guestHost = isGuestHost();
  return (
    <div className="min-h-screen flex flex-col mq-app-main">
      <WorkspaceProvider>
        <main className="flex-1">
          <Suspense fallback={<div className="route-loading" role="status">Loading MerQato One…</div>}>
            <Routes>
              {guestHost ? (
                <>
                  <Route path="/" element={<ToPlatform />} />
                  <Route path="/:slug/*" element={<GuestPage />} />
                </>
              ) : (
                <>
                  <Route path="/" element={<MerqatoHome />} />
                  <Route path="/merqato" element={<MerqatoHome />} />
                  <Route path="/onboarding" element={<OnboardingPage />} />
                  <Route path="/basics" element={<BasicsPage />} />
                  <Route path="/cayo-coco" element={<CayoCocoAccessPage />} />
                  <Route path="/cayococo" element={<Navigate to="/cayo-coco" replace />} />
                  <Route path="/dashboard/*" element={<DashboardPage />} />
                  <Route path="/master-admin" element={<MasterAdminPage />} />
                  <Route path="/g/:slug/*" element={<GuestPage />} />
                </>
              )}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </main>
      </WorkspaceProvider>
    </div>
  );
}

const App = () => (
  <ThemeProvider>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <RouteScrollReset />
        <SearchMeta />
        <AppContent />
      </BrowserRouter>
    </TooltipProvider>
  </ThemeProvider>
);

export default App;
