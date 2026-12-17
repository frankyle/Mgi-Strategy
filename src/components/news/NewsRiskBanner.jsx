// NewsRiskBanner.jsx — drop into any form that has a pair (+ optional date).
// Shows the red-folder news for the currencies in that pair and tells Frank
// to be careful / wait for the news before taking the trade.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { getRedFolders, getCheckedDays, ensureFreshCalendar } from "../../pages/EconomicCalendar/calendarService";
import {
  pairCurrencies,
  todayEAT,
  prettyTime,
  eventStatus,
  adviceFor,
  STATUS_META,
} from "../../utils/newsRisk";

const TONES = {
  red: "bg-red-100 text-red-700",
  amber: "bg-amber-100 text-amber-800",
  green: "bg-green-100 text-green-700",
  slate: "bg-gray-100 text-gray-600",
};

export default function NewsRiskBanner({ pair, date }) {
  const day = date || todayEAT();
  const currencies = useMemo(() => pairCurrencies(pair), [pair]);
  const key = currencies.join(",");
  const [events, setEvents] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [dayChecked, setDayChecked] = useState(false);
  const [, tick] = useState(0);

  useEffect(() => {
    if (!key) {
      setEvents([]);
      setLoaded(false);
      return undefined;
    }
    let active = true;
    (async () => {
      await ensureFreshCalendar(); // quietly refreshes this week's red folders
      const [res, ck] = await Promise.all([
        getRedFolders({ from: day, to: day, currencies: key.split(",") }),
        getCheckedDays({ from: day, to: day }),
      ]);
      if (!active) return;
      setEvents(res.success ? res.data : []);
      setDayChecked(ck.success && ck.days.has(day));
      setLoaded(true);
    })();
    return () => {
      active = false;
    };
  }, [key, day]);

  // keep "starts soon / just released" fresh while the form is open
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 60000);
    return () => clearInterval(id);
  }, []);

  if (!key) return null;

  if (loaded && events.length === 0) {
    if (!dayChecked) {
      return (
        <div className="flex items-start gap-3 rounded-xl border border-gray-300 bg-gray-50 p-3 text-sm text-gray-700">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-gray-500" />
          <p>
            No news data for <b>{day}</b> yet, so I can't say {currencies.join(" / ")} is safe. Open{" "}
            <Link to="/dashboard/news-calendar" className="font-semibold underline">
              News Warning
            </Link>{" "}
            and sync from Forex Factory.
          </p>
        </div>
      );
    }
    return (
      <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
        <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
        <p>
          <b>Safe to trade:</b> no red-folder news for {currencies.join(" / ")} on {day}.
        </p>
      </div>
    );
  }

  if (!loaded) return null;

  const now = new Date();
  return (
    <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 shadow-sm">
      <div className="flex items-start gap-3">
        <AlertTriangle size={20} className="mt-0.5 shrink-0 text-red-600" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="font-bold">
            Red-folder news on {day} for {currencies.join(" / ")}
          </p>
          <ul className="space-y-1">
            {events.map((e) => {
              const status = eventStatus(e, now);
              const meta = STATUS_META[status];
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold tabular-nums">{prettyTime(e.event_time)}</span>
                  <span className="rounded bg-red-600 px-1.5 py-0.5 text-[11px] font-bold text-white">{e.currency}</span>
                  <span className="min-w-0 truncate">{e.title}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${TONES[meta.tone]}`}>
                    {meta.label}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="rounded-lg bg-white/70 p-2.5 font-medium">{adviceFor(events, now)}</p>
          <p className="text-xs text-red-700/80">Times are Tanzania time (EAT).</p>
        </div>
      </div>
    </div>
  );
}
