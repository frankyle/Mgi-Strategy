// QuickJump.jsx — the "search" pill in the top bar. Type a page name and
// press Enter (or click) to jump straight there.
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { menuItems } from "./AppSidebar";
import { useAuthProfile } from "../../hooks/useAuthProfile";

export default function QuickJump() {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const { isAdmin } = useAuthProfile();
  const navigate = useNavigate();

  const matches = useMemo(() => {
    const items = menuItems.filter((i) => !i.adminOnly || isAdmin);
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.title.toLowerCase().includes(q)) : items;
  }, [query, isAdmin]);

  const go = (url) => {
    navigate(url);
    setQuery("");
    setOpen(false);
  };

  return (
    <div className="relative hidden md:block">
      <div className="flex h-10 w-56 items-center gap-2 rounded-full bg-panel2 pl-3.5 pr-4 focus-within:ring-2 focus-within:ring-accent/40">
        <Search size={16} className="shrink-0 text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[0]) go(matches[0].url);
            if (e.key === "Escape") {
              setOpen(false);
              e.currentTarget.blur();
            }
          }}
          placeholder="Jump to a page"
          aria-label="Jump to a page"
          className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
      </div>

      {open && (
        <ul className="absolute right-0 z-30 mt-2 w-64 rounded-3xl bg-panel p-2 shadow-card">
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted">No page called “{query}”</li>
          ) : (
            matches.map((item) => (
              <li key={item.url}>
                <button
                  type="button"
                  onMouseDown={() => go(item.url)}
                  className="flex w-full items-center gap-3 rounded-full px-3 py-2 text-left text-sm font-medium text-ink hover:bg-panel2"
                >
                  <item.icon size={16} className="text-muted" />
                  {item.title}
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
