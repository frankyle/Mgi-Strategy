// Read-only preview card for the public homepage. Not connected to Supabase —
// the real, live version of this lives in src/pages/SignalsFeed.

const statusLabel = {
  active: "Active",
  "closed-win": "Closed, target hit",
  "closed-loss": "Closed, stopped out",
};

export default function PreviewSignalCard({ signal }) {
  const isLong = signal.direction === "long";
  const dirColor = isLong ? "bg-long/[0.15] text-long" : "bg-short/[0.15] text-short";

  return (
    <article className="flex h-full flex-col gap-4 rounded-3xl bg-panel p-5 shadow-card">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted">{signal.market}</p>
          <h3 className="mt-0.5 text-xl font-bold">{signal.pair}</h3>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${dirColor}`}>
          {isLong ? "Long" : "Short"}
        </span>
      </div>

      <dl className="grid grid-cols-3 gap-2 text-sm">
        <div className="rounded-2xl bg-panel2 px-3 py-2.5">
          <dt className="mb-0.5 text-xs text-muted">Entry</dt>
          <dd className="font-semibold">{signal.entry}</dd>
        </div>
        <div className="rounded-2xl bg-short/10 px-3 py-2.5">
          <dt className="mb-0.5 text-xs text-muted">Stop loss</dt>
          <dd className="font-semibold text-short">{signal.stopLoss}</dd>
        </div>
        <div className="rounded-2xl bg-long/10 px-3 py-2.5">
          <dt className="mb-0.5 text-xs text-muted">Take profit</dt>
          <dd className="font-semibold text-long">{signal.takeProfit}</dd>
        </div>
      </dl>

      <p className="flex-1 text-sm leading-relaxed text-muted">{signal.note}</p>

      <div className="flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
        <span>{signal.postedAt}</span>
        <span className="font-semibold">{statusLabel[signal.status]}</span>
      </div>
    </article>
  );
}
