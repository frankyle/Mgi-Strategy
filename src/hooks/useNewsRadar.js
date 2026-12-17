// useNewsRadar — the live picture of "which of my ideas can I trade right now?"
// Loads today's red folders, the days already checked, and your recent
// Traders Ideas, and re-evaluates every 30 seconds.
import { useCallback, useEffect, useMemo, useState } from "react";
import { getIdeas } from "../pages/TradersIdea/TradersIdeaService";
import { getRedFolders, getCheckedDays, ensureFreshCalendar } from "../pages/EconomicCalendar/calendarService";
import { todayEAT, tradeStatus } from "../utils/newsRisk";

const IDEA_WINDOW_DAYS = 14; // ideas older than this stop appearing in the warnings

export default function useNewsRadar({ withIdeas = true } = {}) {
  const [events, setEvents] = useState([]);
  const [checked, setChecked] = useState(() => new Set());
  const [ideas, setIdeas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    await ensureFreshCalendar();
    const today = todayEAT();
    const [ev, ck, id] = await Promise.all([
      getRedFolders({ from: today, to: today }),
      getCheckedDays({ from: today, to: today }),
      withIdeas ? getIdeas() : Promise.resolve(null),
    ]);

    setError(ev.success ? null : ev.error.message);
    if (ev.success) setEvents(ev.data);
    if (ck.success) setChecked(ck.days);

    if (id?.success) {
      const cutoff = new Date(Date.now() - IDEA_WINDOW_DAYS * 86400000).toISOString().slice(0, 10);
      const seen = new Set();
      const recent = [];
      id.data.forEach((i) => {
        const d = String(i.date || "").slice(0, 10);
        if (d && d < cutoff) return;
        const key = `${(i.pair || "").toUpperCase()}|${(i.signal || "").toLowerCase()}`;
        if (!i.pair || seen.has(key)) return;
        seen.add(key);
        recent.push(i);
      });
      setIdeas(recent);
    }
    setLoading(false);
  }, [withIdeas]);

  useEffect(() => {
    load();
    const reload = setInterval(load, 5 * 60 * 1000);
    const tick = setInterval(() => setNow(new Date()), 30 * 1000);
    return () => {
      clearInterval(reload);
      clearInterval(tick);
    };
  }, [load]);

  const todayChecked = checked.has(todayEAT(now));

  const statusFor = useCallback(
    (pair) => tradeStatus(pair, events, now, todayChecked),
    [events, now, todayChecked]
  );

  const ideaStatuses = useMemo(
    () => ideas.map((i) => ({ idea: i, status: tradeStatus(i.pair, events, now, todayChecked) })),
    [ideas, events, now, todayChecked]
  );

  return { events, ideas, ideaStatuses, statusFor, todayChecked, loading, error, now, reload: load };
}
