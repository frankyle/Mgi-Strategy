import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { TrendingUp, TrendingDown, ArrowUpRight } from "lucide-react";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "full", label: "Full Match" },
  { key: "partial", label: "Partial" },
  { key: "none", label: "No Match" },
];

const GRADE_CLS = {
  full: "bg-long/[0.15] text-long",
  partial: "bg-steel/[0.15] text-steel",
  none: "bg-short/[0.15] text-short",
};

function timeAgo(dateStr) {
  if (!dateStr) return null;
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return "Today";
  if (days === 1) return "1 day ago";
  if (days < 7) return `${days} days ago`;
  const weeks = Math.floor(days / 7);
  return `${weeks}w ago`;
}

export default function WatchlistPanel({ pairs, setups }) {
  const [filter, setFilter] = useState("all");

  // Latest setup per pair — setups already come sorted newest-first.
  const latestByPair = useMemo(() => {
    const map = {};
    setups.forEach((s) => {
      if (!map[s.pair]) map[s.pair] = s;
    });
    return map;
  }, [setups]);

  const rows = pairs.map((pair) => ({ pair, setup: latestByPair[pair] || null }));

  const filtered = filter === "all" ? rows : rows.filter((r) => r.setup && r.setup.grade === filter);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="rounded-card bg-panel p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Your pairs</h2>
          <p className="text-xs text-muted">Latest graded setup for each pair you watch</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                filter === f.key ? "bg-pill text-pillink" : "bg-panel2 text-muted hover:text-ink"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-1">
        {filtered.length === 0 ? (
          <div className="rounded-2xl bg-panel2 p-8 text-center text-sm text-muted">
            No pairs match this filter yet.
          </div>
        ) : (
          filtered.map(({ pair, setup }) => {
            const gradeCls = setup ? GRADE_CLS[setup.grade] : null;
            const isLong = setup?.ltf_direction === "long";
            return (
              <div
                key={pair}
                className="flex items-center justify-between gap-3 rounded-full py-2 pl-2 pr-2 transition-colors hover:bg-panel2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-panel2 text-xs font-bold text-ink">
                    {pair.slice(0, 3)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{pair}</p>
                    {setup ? (
                      <p className="flex items-center gap-1 text-xs text-muted">
                        {isLong ? (
                          <TrendingUp size={12} className="text-long" />
                        ) : (
                          <TrendingDown size={12} className="text-short" />
                        )}
                        {setup.htf_timeframe} · {timeAgo(setup.created_at)}
                      </p>
                    ) : (
                      <p className="text-xs text-muted">No setup logged yet</p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {gradeCls && (
                    <span className={`hidden rounded-full px-3 py-1.5 text-[11px] font-bold sm:inline-block ${gradeCls}`}>
                      {setup.grade === "full" ? "Full Match" : setup.grade === "partial" ? "Partial" : "No Match"}
                    </span>
                  )}
                  <Link
                    to="/dashboard/setup-match-grader"
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-pill hover:bg-pill hover:text-pillink"
                    title="Open Setup Match Grader"
                    aria-label={`Open Setup Match Grader for ${pair}`}
                  >
                    <ArrowUpRight size={16} />
                  </Link>
                </div>
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
}
