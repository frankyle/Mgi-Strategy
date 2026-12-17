import { Link } from "react-router-dom";

export default function MarketingFooter() {
  return (
    <footer className="px-3 pb-3">
      <div className="mx-auto max-w-6xl rounded-card bg-panel shadow-card">
        <div className="grid gap-10 p-8 text-sm text-muted md:grid-cols-3 md:p-10">
          <div>
            <p className="mb-2 flex items-center gap-2.5 text-lg font-bold text-ink">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pill text-sm font-extrabold text-pillink">M</span>
              MGI Strategy
            </p>
            <p className="max-w-xs leading-relaxed">
              Daily forex, stock, and commodities trade setups with entry, stop-loss, and take-profit
              levels, tracked straight through to your dashboard.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p className="mb-1 font-semibold text-ink">Quick links</p>
            <Link to="/pricing" className="hover:text-ink">Pricing</Link>
            <Link to="/signin" className="hover:text-ink">Log in</Link>
            <Link to="/signup" className="hover:text-ink">Create account</Link>
          </div>

          <div className="text-xs leading-relaxed">
            <p className="mb-1 text-sm font-semibold text-ink">Risk disclosure</p>
            <p>
              Trading forex and stocks carries a high level of risk and may not be suitable for
              everyone. Signals are educational information, not individual financial advice. Past
              results don't guarantee future performance. Never risk money you can't afford to lose.
            </p>
          </div>
        </div>
        <div className="border-t border-line py-4 text-center text-xs text-muted">
          © {new Date().getFullYear()} MGI Strategy. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
