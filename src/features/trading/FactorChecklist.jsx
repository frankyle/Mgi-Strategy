import { useState } from "react";
import { FACTORS, factorCount, factorItems, mergeReading } from "./factors";
import { readFactors } from "./readFactors";

export default function FactorChecklist({ value, onChange, images, pair, signal }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const items = factorItems(value);
  const unread = FACTORS.filter((f) => items[f.key]?.status === "unread" && items[f.key]?.source === "chart");

  const toggle = (key, on) => onChange({ items: { ...items, [key]: { ...items[key], on, source: "manual" } } });

  const read = async () => {
    setBusy(true);
    setError("");
    try {
      onChange(mergeReading(value, await readFactors({ images, pair, signal })));
    } catch (e) {
      setError(`${e.message} Tick the factors yourself after checking the chart.`);
    }
    setBusy(false);
  };

  return (
    <div className="space-y-2 rounded-2xl border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-extrabold text-ink">
          Entry factors: {factorCount(value)} of {FACTORS.length}
        </p>
        {images && (
          <button
            type="button"
            onClick={read}
            disabled={busy || !images.length}
            className="rounded-full bg-pill px-4 py-2 text-xs font-bold text-pillink disabled:opacity-40"
          >
            {busy ? "Reading…" : "Read from charts"}
          </button>
        )}
      </div>
      {error && <p className="text-sm font-semibold text-short">{error}</p>}
      {unread.length > 0 && (
        <p className="text-sm font-semibold text-short">
          I couldn’t read factor {unread.map((f) => FACTORS.indexOf(f) + 1).join(", ")}. Please check the chart yourself.
        </p>
      )}
      {FACTORS.map((f, i) => {
        const item = items[f.key];
        return (
          <label key={f.key} className="flex cursor-pointer items-start gap-3 rounded-xl bg-panel2 p-3">
            <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={!!item?.on} onChange={(e) => toggle(f.key, e.target.checked)} />
            <span className="text-sm font-semibold text-ink">
              {i + 1}. {f.label}
              {item && (
                <span className="block text-xs font-medium text-muted">
                  {item.source === "manual"
                    ? "Checked by you"
                    : `${{ yes: "Seen on chart", no: "Not on chart", unread: "Couldn’t read" }[item.status]}${item.note ? `: ${item.note}` : ""}`}
                </span>
              )}
            </span>
          </label>
        );
      })}
    </div>
  );
}
