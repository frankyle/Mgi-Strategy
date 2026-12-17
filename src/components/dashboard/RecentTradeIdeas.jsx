import React from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowUpRight, ArrowDownRight } from "lucide-react";

// Pastel fills rotate so neighbouring cards are never the same colour.
const TINTS = ["bg-tinta", "bg-tintb", "bg-tintc", "bg-tint"];

function timeAgo(dateStr) {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  if (hours < 1) return "Just now";
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function RecentTradeIdeas({ ideas }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3 }}
      className="rounded-card bg-panel p-5 shadow-card sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">Recently published</h2>
          <p className="text-xs text-muted">What members see in their Signals feed</p>
        </div>
        <Link
          to="/dashboard/signals"
          className="rounded-full border border-line px-4 py-2 text-xs font-semibold text-ink transition-colors hover:bg-pill hover:text-pillink"
        >
          View signals
        </Link>
      </div>

      {ideas.length === 0 ? (
        <div className="mt-5 rounded-3xl bg-panel2 p-8 text-center">
          <p className="text-sm text-muted">Nothing published yet. Publish a graded setup to share it with members.</p>
          <Link
            to="/dashboard/setup-match-grader"
            className="mt-4 inline-block rounded-full bg-pill px-5 py-2.5 text-xs font-semibold text-pillink"
          >
            Go to Setup Match Grader
          </Link>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {ideas.slice(0, 4).map((idea, i) => {
            const isLong = idea.ltf_direction === "long";
            const Arrow = isLong ? ArrowUpRight : ArrowDownRight;
            return (
              <article key={idea.id} className={`flex min-h-[190px] flex-col justify-between rounded-3xl p-5 text-ink ${TINTS[i % TINTS.length]}`}>
                <div>
                  <p className="text-2xl font-semibold tracking-tight">{idea.pair}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-ink/70">
                    {idea.caption || `${idea.htf_timeframe} setup published to Trade Blog`}
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pill text-pillink">
                      <Arrow size={16} />
                    </span>
                    <span className="text-xs font-bold">{isLong ? "Long" : "Short"}</span>
                  </span>
                  <span className="rounded-full bg-panel/70 px-3 py-1 text-[11px] font-semibold">
                    {timeAgo(idea.published_at || idea.created_at)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
