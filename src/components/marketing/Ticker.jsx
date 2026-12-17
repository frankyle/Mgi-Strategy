import { tickerPairs } from "../../data/marketingSignals";

export default function Ticker() {
  const row = [...tickerPairs, ...tickerPairs];
  return (
    <div className="px-3">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-full bg-pill" aria-hidden="true">
        <div className="ticker-track flex w-max gap-10 whitespace-nowrap px-6 py-3 text-xs font-semibold">
          {row.map((t, i) => (
            <span key={i} className="text-pillink/70">
              {t.pair}{" "}
              <span className={t.delta.startsWith("-") ? "text-short" : "text-long"}>{t.delta}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
