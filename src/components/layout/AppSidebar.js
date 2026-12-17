// AppSidebar.js — navigation for the signed-in app.
//   desktop (lg+): a floating round icon rail on the left, names show on hover
//   phone/tablet : the same links in a slide-in card, opened from "More"
import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  DollarSign,
  Lightbulb,
  Package,
  X,
  LogOut,
  Target,
  Wallet,
  Newspaper,
  FileText,
  Radio,
  CalendarClock,
} from "lucide-react";
import { lazy, Suspense, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "../../supabaseClient";
import { useAuthProfile } from "../../hooks/useAuthProfile";
import ThemeSwitch from "../../theme/ThemeSwitch";

// adminOnly items only render for the admin account — everyone else who
// signs in only ever sees "Signals" in this list.
export const menuItems = [
  { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, adminOnly: true },
  { title: "Setup Match Grader", url: "/dashboard/setup-match-grader", icon: Target, adminOnly: true },
  { title: "Signals", url: "/dashboard/signals", icon: Radio, adminOnly: false },
  { title: "News Warning", url: "/dashboard/news-calendar", icon: CalendarClock, adminOnly: true },
  { title: "Traders Ideas", url: "/dashboard/tradersidea", icon: Lightbulb, adminOnly: true },
  { title: "Weekly Report", url: "/dashboard/weekly-report", icon: FileText, adminOnly: true },
  { title: "Traders Blog", url: "/dashboard/traders-blog", icon: Newspaper, adminOnly: true },
  { title: "Finance Tracker", url: "/dashboard/finance", icon: Wallet, adminOnly: true },
  { title: "Personal Account", url: "/dashboard/personal", icon: DollarSign, adminOnly: true },
  { title: "Funded Account", url: "/dashboard/funded", icon: Package, adminOnly: true },
];

const SupportWhatsApp = lazy(() => import("../common/SupportWhatsApp"));

export function LogoTile({ className = "h-11 w-11" }) {
  return (
    <span
      className={`${className} shrink-0 rounded-2xl bg-pill text-pillink flex items-center justify-center text-base font-extrabold tracking-tight`}
    >
      M
    </span>
  );
}

function useSignOut() {
  const navigate = useNavigate();
  return async () => {
    await supabase.auth.signOut();
    navigate("/signin");
  };
}

function initialsOf(user) {
  return (user?.user_metadata?.full_name || user?.email || "?")
    .trim()
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function AppSidebar({ mobileOpen, setMobileOpen }) {
  const { user, isAdmin } = useAuthProfile();
  const handleLogout = useSignOut();
  const visibleItems = menuItems.filter((item) => !item.adminOnly || isAdmin);

  // close the phone drawer with Escape
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setMobileOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, setMobileOpen]);

  return (
    <>
      {/* ============ Desktop rail ============ */}
      <aside className="hidden lg:flex fixed left-4 top-4 bottom-4 z-30 w-[68px] flex-col items-center justify-between rounded-full bg-panel shadow-card py-5">
        <nav aria-label="Main" className="flex flex-col items-center gap-1.5 pt-1">
          {visibleItems.map((item) => (
            <NavLink
              key={item.title}
              to={item.url}
              end
              aria-label={item.title}
              className={({ isActive }) =>
                `group relative h-11 w-11 rounded-full flex items-center justify-center transition-colors ${
                  isActive ? "bg-pill text-pillink" : "text-muted hover:bg-panel2 hover:text-ink"
                }`
              }
            >
              <item.icon className="w-5 h-5" />
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-full bg-pill px-3 py-1.5 text-xs font-semibold text-pillink opacity-0 -translate-x-1 transition group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0">
                {item.title}
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="flex flex-col items-center gap-1.5">
          {user && (
            <Suspense fallback={null}>
              <SupportWhatsApp variant="rail" />
            </Suspense>
          )}
          {user && (
            <button
              onClick={handleLogout}
              aria-label="Log out"
              className="group relative h-11 w-11 rounded-full flex items-center justify-center text-muted hover:bg-short/10 hover:text-short transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="pointer-events-none absolute left-full ml-3 whitespace-nowrap rounded-full bg-pill px-3 py-1.5 text-xs font-semibold text-pillink opacity-0 -translate-x-1 transition group-hover:opacity-100 group-hover:translate-x-0">
                Log out
              </span>
            </button>
          )}
        </div>
      </aside>

      {/* ============ Phone / tablet drawer ============ */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              key="scrim"
              className="fixed inset-0 z-40 bg-ink/30 backdrop-blur-sm lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              key="drawer"
              className="fixed z-50 left-3 top-3 bottom-3 w-72 max-w-[85vw] rounded-[32px] bg-panel shadow-card p-4 flex flex-col lg:hidden"
              initial={{ x: "-110%" }}
              animate={{ x: 0 }}
              exit={{ x: "-110%" }}
              transition={{ type: "tween", duration: 0.25, ease: "easeOut" }}
            >
              <div className="flex items-center justify-between mb-4">
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5">
                  <LogoTile className="h-10 w-10" />
                  <span className="font-bold text-ink">MGI Strategy</span>
                </Link>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="h-10 w-10 rounded-full bg-panel2 text-ink flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>

              <nav aria-label="Main" className="flex-1 overflow-y-auto -mx-1 px-1">
                <ul className="space-y-1">
                  {visibleItems.map((item) => (
                    <li key={item.title}>
                      <NavLink
                        to={item.url}
                        end
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 rounded-full px-4 py-3 text-sm font-semibold transition-colors ${
                            isActive ? "bg-pill text-pillink" : "text-ink hover:bg-panel2"
                          }`
                        }
                      >
                        <item.icon className="w-5 h-5 shrink-0" />
                        <span className="truncate">{item.title}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className="pt-4 space-y-3">
                <ThemeSwitch className="w-full justify-between [&>button]:flex-1 [&>button]:justify-center" />
                {user && (
                  <Suspense fallback={null}>
                    <SupportWhatsApp variant="sidebar" />
                  </Suspense>
                )}
                {user && (
                  <div className="flex items-center gap-3 rounded-full bg-panel2 p-2 pr-3">
                    <span className="h-10 w-10 shrink-0 rounded-full bg-tint text-accent text-xs font-bold flex items-center justify-center">
                      {initialsOf(user)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-ink truncate">
                        {user.user_metadata?.full_name || "Trader"}
                      </p>
                      <p className="text-[11px] text-muted truncate">{user.email}</p>
                    </div>
                    <button
                      onClick={handleLogout}
                      aria-label="Log out"
                      className="h-9 w-9 shrink-0 rounded-full text-short hover:bg-short/10 flex items-center justify-center"
                    >
                      <LogOut size={18} />
                    </button>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}

export { initialsOf };
