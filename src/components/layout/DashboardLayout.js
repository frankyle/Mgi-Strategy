import { Outlet, Link, useLocation } from "react-router-dom";
import { AppSidebar, LogoTile, initialsOf } from "./AppSidebar";
import { BottomNav } from "./BottomNav";
import QuickJump from "./QuickJump";
import ThemeSwitch from "../../theme/ThemeSwitch";
import { motion } from "framer-motion";
import NewsBell from "../news/NewsBell";
import { lazy, Suspense, useState } from "react";
import { useAuthProfile } from "../../hooks/useAuthProfile";

const SupportWhatsApp = lazy(() => import("../common/SupportWhatsApp"));

const TITLES = {
  "/dashboard": "Dashboard",
  "/dashboard/personal": "Personal Account",
  "/dashboard/funded": "Funded Account",
  "/dashboard/tradersidea": "Traders Ideas",
  "/dashboard/setup-match-grader": "Setup Match Grader",
  "/dashboard/weekly-report": "Weekly Report",
  "/dashboard/traders-blog": "Traders Blog",
  "/dashboard/signals": "Signals",
  "/dashboard/finance": "Finance Tracker",
  "/dashboard/news-calendar": "News Warning",
};

export function DashboardLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuthProfile();
  const location = useLocation();

  const title = TITLES[location.pathname] || "MGI Strategy";

  return (
    <div className="min-h-screen">
      <AppSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* everything to the right of the floating rail */}
      <div className="flex min-h-screen min-w-0 flex-col lg:pl-[100px]">
        {/* ============ Top bar ============ */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-3 py-3 sm:px-6 lg:pl-2 lg:pr-6 lg:pt-4">
          <Link to="/dashboard" className="flex min-w-0 items-center gap-3" aria-label="MGI Strategy home">
            <LogoTile />
            <span className="hidden truncate rounded-full bg-panel px-5 py-2.5 text-sm font-bold text-ink shadow-card sm:block">
              {title}
            </span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-panel p-1.5 shadow-card">
            <QuickJump />
            <ThemeSwitch className="hidden sm:inline-flex" />
            <ThemeSwitch iconOnly className="sm:hidden" />
            {!user ? (
              <>
                <Link
                  to="/signin"
                  className="rounded-full px-4 py-2 text-sm font-semibold text-ink hover:bg-panel2"
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-full bg-pill px-4 py-2 text-sm font-semibold text-pillink"
                >
                  Sign up
                </Link>
              </>
            ) : (
              <>
                <NewsBell />
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-tint text-xs font-bold text-accent"
                  title={user.user_metadata?.full_name || user.email}
                >
                  {initialsOf(user)}
                </span>
              </>
            )}
          </div>
        </header>

        <motion.main
          className="flex-1 px-3 pb-32 pt-1 sm:px-6 lg:pl-2 lg:pr-6 lg:pb-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <Outlet />
        </motion.main>
      </div>

      {/* Phone bottom navigation */}
      <BottomNav onMore={() => setMobileOpen(true)} />

      {/* Customer support WhatsApp: only exists inside the signed-in app */}
      <Suspense fallback={null}>
        <SupportWhatsApp />
      </Suspense>
    </div>
  );
}
