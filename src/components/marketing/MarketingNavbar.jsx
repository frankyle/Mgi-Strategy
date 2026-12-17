import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { useAuthProfile } from "../../hooks/useAuthProfile";
import ThemeSwitch from "../../theme/ThemeSwitch";

const linkCls = ({ isActive }) =>
  `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
    isActive ? "bg-pill text-pillink" : "text-muted hover:text-ink"
  }`;

export default function MarketingNavbar() {
  const { session } = useAuthProfile();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  const cta = session ? (
    <Link
      to="/dashboard"
      onClick={close}
      className="rounded-full bg-accent px-5 py-2.5 text-center text-sm font-semibold text-onaccent transition-transform hover:scale-[1.03]"
    >
      Go to dashboard
    </Link>
  ) : (
    <Link
      to="/signup"
      onClick={close}
      className="rounded-full bg-accent px-5 py-2.5 text-center text-sm font-semibold text-onaccent transition-transform hover:scale-[1.03]"
    >
      Get started
    </Link>
  );

  return (
    <header className="sticky top-0 z-30 px-3 pt-3">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between rounded-full bg-panel/90 pl-2.5 pr-2.5 shadow-card backdrop-blur"
      >
        <Link to="/" onClick={close} className="flex items-center gap-2.5 text-ink" aria-label="MGI Strategy home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pill text-base font-extrabold text-pillink">
            M
          </span>
          <span className="hidden text-base font-bold tracking-tight sm:block">MGI Strategy</span>
        </Link>

        {/* desktop */}
        <div className="hidden items-center gap-1 rounded-full bg-panel2 p-1 md:flex">
          <NavLink to="/" end className={linkCls}>Home</NavLink>
          <NavLink to="/pricing" className={linkCls}>Pricing</NavLink>
          {!session && <NavLink to="/signin" className={linkCls}>Log in</NavLink>}
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <ThemeSwitch />
          {cta}
        </div>

        {/* phone */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeSwitch iconOnly />
          <button
            className="flex h-11 w-11 items-center justify-center rounded-full bg-panel2 text-ink"
            onClick={() => setOpen((o) => !o)}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>

      {open && (
        <div className="mx-auto mt-2 flex max-w-6xl flex-col gap-1 rounded-[28px] bg-panel p-3 shadow-card md:hidden">
          <NavLink to="/" end onClick={close} className={({ isActive }) => `rounded-full px-5 py-3 text-sm font-semibold ${isActive ? "bg-pill text-pillink" : "text-ink"}`}>
            Home
          </NavLink>
          <NavLink to="/pricing" onClick={close} className={({ isActive }) => `rounded-full px-5 py-3 text-sm font-semibold ${isActive ? "bg-pill text-pillink" : "text-ink"}`}>
            Pricing
          </NavLink>
          {!session && (
            <NavLink to="/signin" onClick={close} className={({ isActive }) => `rounded-full px-5 py-3 text-sm font-semibold ${isActive ? "bg-pill text-pillink" : "text-ink"}`}>
              Log in
            </NavLink>
          )}
          <div className="mt-2 flex flex-col">{cta}</div>
        </div>
      )}
    </header>
  );
}
