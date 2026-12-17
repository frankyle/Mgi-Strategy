import React, { useMemo } from "react";
import { motion } from "framer-motion";

const CHIPS = [
  { grade: "full", label: "Full Match", cls: "bg-long" },
  { grade: "partial", label: "Partial Match", cls: "bg-steel" },
  { grade: "none", label: "No Match", cls: "bg-short" },
];

export default function GradingSnapshot({ setups }) {
  const counts = useMemo(() => {
    const c = { full: 0, partial: 0, none: 0 };
    setups.forEach((s) => {
      if (c[s.grade] !== undefined) c[s.grade] += 1;
    });
    return c;
  }, [setups]);

  const total = setups.length;
  const fullRate = total ? Math.round((counts.full / total) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="rounded-card bg-panel p-5 shadow-card sm:p-6"
    >
      <h2 className="text-lg font-semibold text-ink">Grading snapshot</h2>
      <p className="text-xs text-muted">Every setup logged in Setup Match Grader</p>

      <div className="mt-5 flex items-baseline gap-2">
        <span className="text-5xl font-semibold tracking-tight text-ink">{fullRate}%</span>
        <span className="text-sm text-muted">were a Full Match</span>
      </div>

      <div className="mt-6 space-y-5">
        {CHIPS.map(({ grade, label, cls }, i) => {
          const pct = total ? Math.round((counts[grade] / total) * 100) : 0;
          return (
            <motion.div
              key={grade}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
            >
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-medium text-ink">
                  <span className={`h-2.5 w-2.5 rounded-full ${cls}`} />
                  {label}
                </span>
                <span className="text-sm font-semibold text-ink">
                  {counts[grade]} <span className="font-normal text-muted">· {pct}%</span>
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-panel2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8, delay: 0.6 + i * 0.1 }}
                  className={`h-full rounded-full ${cls}`}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {total < 30 && (
        <p className="mt-6 rounded-2xl bg-panel2 px-4 py-3 text-xs text-muted">
          {30 - total} more logged setup{30 - total === 1 ? "" : "s"} to a reliable read.
        </p>
      )}
    </motion.div>
  );
}
