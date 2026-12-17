// The one solid-accent card on the dashboard: the main thing you do here.
import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Plus } from "lucide-react";

export default function GradeSetupCard({ count, loading }) {
  return (
    <div className="relative flex min-h-[260px] flex-col justify-between overflow-hidden rounded-card bg-accent p-6 text-onaccent shadow-card">
      <span aria-hidden="true" className="absolute -bottom-16 -right-12 h-56 w-56 rounded-full bg-onaccent/10" />

      <div className="relative flex items-start justify-between gap-4">
        <p className="text-2xl font-medium leading-tight text-onaccent/90">
          Grade a<br />
          new setup
        </p>
        <Link
          to="/dashboard/setup-match-grader"
          aria-label="Open Setup Match Grader"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-onaccent/20 transition-colors hover:bg-onaccent/30"
        >
          <ArrowUpRight size={18} />
        </Link>
      </div>

      <div className="relative mt-6 flex items-end justify-between gap-4">
        <Link
          to="/dashboard/setup-match-grader"
          className="inline-flex items-center gap-2 rounded-full bg-onaccent px-5 py-3 text-sm font-semibold text-ink transition-transform hover:scale-[1.03]"
        >
          <Plus size={16} /> Grade a setup
        </Link>
        <p className="text-right leading-none">
          <span className="block text-5xl font-semibold tracking-tight">{loading ? "…" : count}</span>
          <span className="mt-1 block text-xs text-onaccent/80">logged this week</span>
        </p>
      </div>
    </div>
  );
}
