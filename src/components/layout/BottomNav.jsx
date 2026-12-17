// BottomNav.jsx — phone-only floating tab bar (hidden from the lg breakpoint up).
import { NavLink } from "react-router-dom";
import { LayoutDashboard, Target, Lightbulb, FileText, Radio, Menu } from "lucide-react";
import { useAuthProfile } from "../../hooks/useAuthProfile";

const ADMIN_TABS = [
  { title: "Home", url: "/dashboard", icon: LayoutDashboard },
  { title: "Grader", url: "/dashboard/setup-match-grader", icon: Target },
  { title: "Ideas", url: "/dashboard/tradersidea", icon: Lightbulb },
  { title: "Report", url: "/dashboard/weekly-report", icon: FileText },
];
const USER_TABS = [{ title: "Signals", url: "/dashboard/signals", icon: Radio }];

export function BottomNav({ onMore }) {
  const { isAdmin } = useAuthProfile();
  const tabs = isAdmin ? ADMIN_TABS : USER_TABS;

  return (
    <nav
      aria-label="Quick navigation"
      className="lg:hidden fixed inset-x-3 z-20"
      style={{ bottom: "calc(0.75rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <ul className="mx-auto flex max-w-md items-stretch gap-1 rounded-full bg-panel/95 p-1.5 shadow-card backdrop-blur">
        {tabs.map((t) => (
          <li key={t.url} className="flex-1">
            <NavLink
              to={t.url}
              end
              className={({ isActive }) =>
                `flex h-14 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold transition-colors ${
                  isActive ? "bg-pill text-pillink" : "text-muted"
                }`
              }
            >
              <t.icon className="h-5 w-5" />
              {t.title}
            </NavLink>
          </li>
        ))}
        <li className="flex-1">
          <button
            onClick={onMore}
            className="flex h-14 w-full flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-semibold text-muted"
          >
            <Menu className="h-5 w-5" />
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
