// The "trade before the news" switch. It can only be used while news is pending.
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { LEVEL_STYLE } from "../../utils/newsRisk";

export default function NewsGate({ status, loading, pending, accepted, onChange }) {
  const Icon = pending ? AlertTriangle : ShieldCheck;
  const style = LEVEL_STYLE[status.level];
  return (
    <div className={`rounded-2xl border p-4 ${loading ? "border-line bg-panel2" : style.card}`}>
      <p className="flex items-center gap-2 text-sm font-extrabold text-ink">
        <Icon size={16} /> {loading ? "Checking the news…" : status.title}
      </p>
      {!loading && <p className="mt-1 text-xs font-medium text-ink">{status.detail}</p>}

      <label className={`mt-3 flex items-center gap-3 text-sm font-bold ${pending ? "cursor-pointer text-short" : "text-muted opacity-60"}`}>
        <input
          type="checkbox"
          role="switch"
          className="h-5 w-5"
          disabled={loading || !pending}
          checked={pending && accepted}
          onChange={(e) => onChange(e.target.checked)}
        />
        Trade before the news, at my own risk
      </label>
      {!loading && pending && accepted && (
        <p className="mt-2 text-xs font-semibold text-short">
          You are breaking your rule of waiting until the news passes. This is noted on the trade.
        </p>
      )}
    </div>
  );
}
