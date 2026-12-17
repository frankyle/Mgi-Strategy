import { motion } from "framer-motion";

// Colour here carries meaning only where the number does (P&L sign); the rest
// use the theme accent so the row doesn't look like a traffic light.
const BUBBLE = {
  green: "bg-long/[0.15] text-long",
  red: "bg-short/[0.15] text-short",
  blue: "bg-steel/[0.15] text-steel",
  purple: "bg-tint text-accent",
  indigo: "bg-tint text-accent",
  orange: "bg-tint text-accent",
};

export function MetricCard({ title, value, icon: Icon, trend, trendLabel, delay = 0, color = "blue" }) {
  const bubble = BUBBLE[color] || BUBBLE.blue;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
      className="rounded-card bg-panel p-5 shadow-card"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-medium text-muted">{title}</h3>
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${bubble}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-x-2.5 gap-y-1">
        <span className="text-4xl font-semibold tracking-tight text-ink">{value}</span>
        {trend && (
          <span
            className={`mb-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${
              trend.isPositive ? "bg-long/[0.15] text-long" : "bg-short/[0.15] text-short"
            }`}
          >
            {trend.isPositive ? "+" : "−"}
            {Math.abs(trend.value)}%
          </span>
        )}
      </div>

      {trendLabel && <p className="mt-2 text-xs text-muted">{trendLabel}</p>}
    </motion.div>
  );
}
