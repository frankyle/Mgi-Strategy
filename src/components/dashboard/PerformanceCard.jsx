// Net P&L over the last 8 weeks, drawn from the same trades as the metric cards.
import React, { useMemo } from "react";
import { motion } from "framer-motion";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { weeklyCumulativePnl } from "../../utils/dashboardStats";

const money = (n) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;

function Tip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-2xl bg-pill px-3.5 py-2.5 text-pillink shadow-card">
      <p className="text-[11px] opacity-70">Week of {row.label}</p>
      <p className="text-sm font-bold">{money(row.total)} total</p>
      <p className={`text-[11px] font-semibold ${row.weekly >= 0 ? "text-long" : "text-short"}`}>
        {row.weekly >= 0 ? "+" : "−"}${Math.abs(row.weekly).toLocaleString("en-US", { maximumFractionDigits: 0 })} that week
      </p>
    </div>
  );
}

export default function PerformanceCard({ trades, loading }) {
  const data = useMemo(() => weeklyCumulativePnl(trades, 8), [trades]);
  const last = data[data.length - 1]?.total ?? 0;
  const hasTrades = data.some((d) => d.weekly !== 0);
  const up = last >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="flex min-h-[260px] flex-col rounded-card bg-panel p-5 shadow-card sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">Performance</h2>
          <p className="text-xs text-muted">Net P&amp;L across personal and funded trades, last 8 weeks</p>
        </div>
        {!loading && hasTrades && (
          <span
            className={`rounded-full px-3 py-1.5 text-sm font-bold ${up ? "bg-long/[0.15] text-long" : "bg-short/[0.15] text-short"}`}
          >
            {up ? "+" : ""}
            {money(last)}
          </span>
        )}
      </div>

      {loading ? (
        <div className="flex flex-1 items-center justify-center text-sm text-muted">Loading…</div>
      ) : !hasTrades ? (
        <div className="flex flex-1 items-center justify-center text-center text-sm text-muted">
          No trades in the last 8 weeks. Log one in Personal or Funded Account and your curve shows up here.
        </div>
      ) : (
        <div className="mt-4 h-52 w-full text-accent sm:h-60">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="perfFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="currentColor" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 6" stroke="currentColor" strokeOpacity={0.12} />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#8a8791" }}
                interval="preserveStartEnd"
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={56}
                tick={{ fontSize: 11, fill: "#8a8791" }}
                tickFormatter={(v) => money(v)}
              />
              <Tooltip content={<Tip />} cursor={{ stroke: "currentColor", strokeOpacity: 0.3 }} />
              <Area
                type="monotone"
                dataKey="total"
                stroke="currentColor"
                strokeWidth={3}
                fill="url(#perfFill)"
                dot={false}
                activeDot={{ r: 5, strokeWidth: 0, fill: "currentColor" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </motion.div>
  );
}
