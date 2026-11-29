import { lazy, Suspense, useEffect, useLayoutEffect, useState } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
  useLocation,
} from "react-router-dom";
import {
  Navbar,
  CartDrawer,
  ScrollToTopButton,
  ScrollToTop,
  Footer,
  SectionDivider,
} from "../components";
import FadeInSection from "../components/ui/FadeInSection.jsx";
import ErrorBoundary from "../components/ui/ErrorBoundary.jsx";
import SectionSubnav, {
  sectionForPath,
} from "../components/layout/Navbar/SectionSubnav.jsx";
import HomeInstagramSection from "../features/home/InstagramFeed/HomeInstagramSection.jsx";
import { ToastProvider } from "../contexts/ToastContext";
import usePageAppearance, { pageSlugForPath } from "../hooks/usePageAppearance.js";
import "./PageAppearance.css";
import LivePreviewEditorBridge from "../components/cms/LivePreviewEditorBridge.jsx";

// Pages — HomePage eager (initial route/LCP), rest lazy per route
import HomePage from "../pages/HomePage.jsx";
const EventPage = lazy(() => import("../pages/EventPage/EventPage.jsx"));
const WeddingPage = lazy(() => import("../pages/EventPage/WeddingPage.jsx"));
const MohippaPage = lazy(() => import("../pages/MohippaPage.jsx"));
const ArtPage = lazy(() => import("../pages/ArtPage.jsx"));
const GalleriPage = lazy(() => import("../pages/GalleriPage.jsx"));
const TeamPage = lazy(() => import("../pages/TeamPage.jsx"));
const MansPortfolioPage = lazy(() => import("../pages/MansPortfolioPage.jsx"));
const AnnPortfolioPage = lazy(() => import("../pages/AnnPortfolioPage.jsx"));
const AnnCeramicsPage = lazy(() => import("../pages/AnnCeramicsPage.jsx"));
const KurserPage = lazy(() => import("../pages/KurserPage.jsx"));
const KurserIndexPage = lazy(() => import("../pages/KurserIndexPage.jsx"));
const ContactPage = lazy(() => import("../pages/ContactPage.jsx"));
const AdminPage = lazy(() => import("../pages/AdminPage/AdminPage.jsx"));
// BUTIK
const ButikPage = lazy(() => import("../pages/ButikPage.jsx"));
const ProductDetailPage = lazy(() => import("../pages/ProductDetailPage.jsx"));
const EventDetailPage = lazy(() => import("../pages/EventDetailPage.jsx"));
const EventsPage = lazy(() => import("../pages/EventsPage.jsx"));
const CartPage = lazy(() => import("../pages/CartPage.jsx"));
const CheckoutPage = lazy(() => import("../pages/CheckoutPage/CheckoutPage.jsx"));
const SuccessPage = lazy(() => import("../pages/SuccessPage.jsx"));
const CancelPage = lazy(() => import("../pages/CancelPage.jsx"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage.jsx"));
import { ContactSection } from "../features/contact";
import { normalizePath } from "../config/routes.js";

// Pages that carry their own contact block, and the purchase flow, where a booking
// form would pull people away from paying.
const NO_SITE_CONTACT = [
  "/om-oss",
  "/ann",
  "/kontakt",
  "/kurser/konst",
  "/kurser/yoga",
  "/varukorg",
  "/checkout",
  "/success",
  "/cancel",
];
// Instagram is inspiration, not a next step; it stays where people come to look.
const INSTAGRAM_PATHS = ["/", "/galleri"];
// Preselects the form's subject chip for the page the visitor is on.
const CONTACT_SUBJECT_BY_PATH = {
  "/event/brollop": "wedding",
  "/event": "party",
  "/gruppdagar": "group",
  "/kurser": "course",
};

function App() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (!window.matchMedia) {
      setPrefersReducedMotion(false);
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = (event) => setPrefersReducedMotion(event.matches);

    setPrefersReducedMotion(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);

    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  // Initialize Lenis smooth scroll globally for mouse users who allow motion. Touch devices
  // scroll natively and reduced motion asks for no smoothing, so neither loads gsap or Lenis here;
  // the parallax components import and register gsap themselves.
  useEffect(() => {
    if (prefersReducedMotion || window.matchMedia?.("(pointer: coarse)").matches) return undefined;

    let cancelled = false;
    let cleanup;

    (async () => {
      const [{ default: gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("lenis"),
      ]);
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);

      const lenis = new Lenis({
        duration: 1.2,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        orientation: "vertical",
        smoothWheel: true,
        wheelMultiplier: 1,
        touchMultiplier: 2,
      });

      window.storegardenLenis = lenis;

      // Connect Lenis with GSAP ScrollTrigger
      lenis.on("scroll", ScrollTrigger.update);

      const tickerCallback = (time) => {
        lenis.raf(time * 1000);
      };

      gsap.ticker.add(tickerCallback);
      gsap.ticker.lagSmoothing(0);

      cleanup = () => {
        if (window.storegardenLenis === lenis) {
          window.storegardenLenis = null;
        }
        lenis.destroy();
        gsap.ticker.remove(tickerCallback);
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [prefersReducedMotion]);

  return (
    <Router>
      <ToastProvider>
        <ScrollToTop />
        <AppContent />
        <ScrollToTopButton />
      </ToastProvider>
    </Router>
  );
}

export default App;

function AppContent() {
  const location = useLocation();
  const appearance = usePageAppearance(pageSlugForPath(location.pathname));
  const isAdminRoute = location.pathname.startsWith("/admin");
  const isHomePage = location.pathname === "/";
  const path = normalizePath(location.pathname);
  const showSiteContact =
    !isAdminRoute && !NO_SITE_CONTACT.some((prefix) => path.startsWith(prefix));
  const showInstagram = INSTAGRAM_PATHS.includes(path);
  // Any top-level route with children gets a subnav bar, not just /event; the home page has none.
  const isSubnavSection = sectionForPath(location.pathname) !== null;

  useLayoutEffect(() => {
    if (isSubnavSection && !isAdminRoute) {
      document.body.classList.add("event-subnav-active");
    } else {
      document.body.classList.remove("event-subnav-active");
    }
  }, [isSubnavSection, isAdminRoute]);

  return (
    <div
      className={isAdminRoute ? "admin-app" : isHomePage ? "home-app" : "page-app"}
      data-cms-theme={appearance.pageTheme}
      data-cms-hero-layout={appearance.heroLayout}
      data-cms-hero-overlay={appearance.heroOverlay}
      data-cms-section-spacing={appearance.sectionSpacing}
    >
      <LivePreviewEditorBridge pathname={location.pathname} />
      {!isAdminRoute && <Navbar />}
      {!isAdminRoute && <SectionSubnav />}
      {!isAdminRoute && <CartDrawer />}
      {/* One Suspense for the page and everything under it: navigations run as transitions, so the
          old page stays until the next one has loaded and is then swapped at once, with no blank or
          faded frame in between. On a first load the contact form and footer wait for the page instead
          of showing alone under the navbar. It sits outside the per-page ErrorBoundary, whose new key
          on every page would otherwise mount a fresh, empty boundary. */}
      <Suspense fallback={null}>
      <ErrorBoundary key={path}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/event" element={<EventPage />} />
          <Route path="/event/brollop" element={<WeddingPage />} />
          <Route path="/gruppdagar" element={<MohippaPage />} />
          <Route
            path="/mohippa"
            element={<Navigate to="/gruppdagar/" replace />}
          />
          {/* /konst was the maleri & keramik hub before the two course hubs
              got a shared parent. GitHub Pages cannot 301, so the old URL is
              forwarded here (and by a static redirect page in dist/konst/
              for direct hits). */}
          <Route
            path="/konst"
            element={<Navigate to="/kurser/konst/" replace />}
          />
          <Route path="/kurser" element={<KurserIndexPage />} />
          <Route path="/kurser/yoga" element={<KurserPage />} />
          <Route path="/kurser/konst" element={<ArtPage />} />
          <Route path="/galleri" element={<GalleriPage />} />
          {/* BUTIK */}
          <Route path="/butik" element={<ButikPage />} />
          <Route path="/butik/:productId" element={<ProductDetailPage />} />
          <Route path="/varukorg" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/success" element={<SuccessPage />} />
          <Route path="/cancel" element={<CancelPage />} />
          <Route path="/om-oss" element={<TeamPage />} />
          <Route path="/om-oss/portfolj/mans" element={<MansPortfolioPage />} />
          <Route path="/ann" element={<AnnPortfolioPage />} />
          <Route path="/ann/keramik" element={<AnnCeramicsPage />} />
          <Route path="/evenemang" element={<EventsPage />} />
          <Route path="/evenemang/:slug" element={<EventDetailPage />} />
          <Route path="/kontakt" element={<ContactPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </ErrorBoundary>
      {showSiteContact && (
        <div id={isHomePage ? "home-contact" : "site-contact"}>
          <ContactSection initialSubject={CONTACT_SUBJECT_BY_PATH[path] ?? ""} />
        </div>
      )}
      {showInstagram && (
        <>
          <SectionDivider above="alt" below="green" variant="wave" />
          <FadeInSection rootMargin="0px 0px 20% 0px" threshold={0.1}>
            <HomeInstagramSection />
          </FadeInSection>
          <SectionDivider above="green" below="alt" variant="hill" />
        </>
      )}
      {!isAdminRoute && <Footer />}
      </Suspense>
    </div>
  );
}
