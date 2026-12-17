// EconomicCalendar.jsx — "News Warning": the page that tells you which of your
// ideas to WAIT on, when it is OK to take the entry, and when it is SAFE to trade.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  CloudDownload,
  ImageUp,
  Loader2,
  ShieldAlert,
  Trash2,
  X,
  Check,
} from "lucide-react";
import {
  readCalendarScreenshot,
  saveRedFolders,
  markDaysChecked,
  getRedFolders,
  deleteRedFolder,
  syncFromForexFactory,
  checkDatabase,
} from "./calendarService";
import useNewsRadar from "../../hooks/useNewsRadar";
import {
  todayEAT,
  prettyTime,
  eventStatus,
  pairCurrencies,
  STATUS_META,
  LEVEL_STYLE,
} from "../../utils/newsRisk";

const TONES = {
  red: "bg-short/15 text-short",
  amber: "bg-amber-500/15 text-amber-600",
  green: "bg-long/15 text-long",
  slate: "bg-panel2 text-muted",
};

const dayLabel = (iso) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short" });

const shiftDay = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/* ---------- one idea (or typed pair) with its verdict ---------- */
function StatusCard({ pair, signal, status }) {
  const style = LEVEL_STYLE[status.level];
  const upcoming = status.events.filter((e) => e.event_time && e.status !== "done").slice(0, 3);
  const Icon = status.level === "safe" ? CheckCircle2 : status.level === "wait" ? ShieldAlert : AlertTriangle;
  return (
    <div className={`rounded-2xl border p-4 ${style.card}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-base font-extrabold text-ink">{pair.toUpperCase()}</span>
          {signal && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                signal.toLowerCase() === "buy" ? "bg-long/15 text-long" : "bg-short/15 text-short"
              }`}
            >
              {signal.toUpperCase()}
            </span>
          )}
          <span className="text-xs text-muted">{status.currencies.join(" / ")}</span>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ${style.chip}`}>
          <Icon size={14} />
          {status.title}
        </span>
      </div>
      <p className="mt-2 text-sm font-medium text-ink">{status.detail}</p>
      {upcoming.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {upcoming.map((e) => (
            <li key={e.id} className="rounded-full bg-panel px-2.5 py-1 text-[11px] font-semibold text-ink">
              {prettyTime(e.event_time)} · {e.currency} {e.title}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function EventRow({ e, onDelete, now, affected }) {
  const status = STATUS_META[eventStatus(e, now)];
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-panel2 px-4 py-3">
      <span className="w-20 shrink-0 text-sm font-bold tabular-nums text-ink">{prettyTime(e.event_time)}</span>
      <span className="rounded-md bg-short px-2 py-0.5 text-xs font-bold text-white">{e.currency}</span>
      <span className="min-w-0 flex-1 text-sm font-semibold text-ink">{e.title}</span>
      {affected && (
        <span className="text-xs font-semibold text-short">
          {affected.length ? `Hold: ${affected.join(", ")}` : "No idea affected"}
        </span>
      )}
      <span className="text-xs text-muted">
        {e.actual ? `Actual ${e.actual} · ` : ""}
        {e.forecast ? `Fcst ${e.forecast}` : ""}
        {e.previous ? ` · Prev ${e.previous}` : ""}
      </span>
      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${TONES[status.tone]}`}>{status.label}</span>
      {onDelete && (
        <button
          onClick={() => onDelete(e)}
          aria-label="Remove event"
          className="rounded-full p-1.5 text-muted hover:bg-short/10 hover:text-short"
        >
          <Trash2 size={15} />
        </button>
      )}
    </li>
  );
}

export default function EconomicCalendar() {
  const radar = useNewsRadar({ withIdeas: true });
  const { now } = radar;

  const [saved, setSaved] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [range, setRange] = useState("week"); // today | week | all
  const [currency, setCurrency] = useState("ALL");
  const [db, setDb] = useState(null); // { ok, message, count }
  const [typedPair, setTypedPair] = useState("");
  const [notifPerm, setNotifPerm] = useState(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission
  );

  // screenshot
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [reading, setReading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [extracted, setExtracted] = useState(null);
  const [fullDay, setFullDay] = useState(false);
  const fileInput = useRef(null);

  const today = todayEAT(now);

  const refreshDb = useCallback(async () => setDb(await checkDatabase()), []);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await getRedFolders({ from: shiftDay(todayEAT(), -14) });
    if (res.success) setSaved(res.data);
    else toast.error(res.error.message, { duration: 9000 });
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshDb();
    load();
  }, [refreshDb, load]);

  const afterSave = () => {
    load();
    radar.reload();
    refreshDb();
  };

  /* ---- live sync ---- */
  const syncLive = async (week = "this") => {
    setSyncing(true);
    const res = await syncFromForexFactory(week);
    setSyncing(false);
    if (!res.success) return toast.error(res.error.message, { duration: 9000 });
    toast.success(`${res.saved} red folder${res.saved === 1 ? "" : "s"} saved · ${res.days} days checked (${week} week).`);
    if (res.checkedWarning) toast.error(res.checkedWarning, { duration: 9000 });
    setRange("week");
    afterSave();
  };

  /* ---- screenshot ---- */
  const pickFile = useCallback((f) => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setExtracted(null);
    const reader = new FileReader();
    reader.onloadend = () => setPreview(reader.result);
    reader.readAsDataURL(f);
  }, []);

  useEffect(() => {
    const onPaste = (ev) => {
      const item = [...(ev.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
      if (item) pickFile(item.getAsFile());
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pickFile]);

  const readScreenshot = async () => {
    if (!file) return;
    setReading(true);
    setProgress(0);
    const res = await readCalendarScreenshot(file, setProgress);
    setReading(false);
    if (!res.success) return toast.error(res.error.message, { duration: 9000 });
    const reds = res.events.filter((e) => e.impact === "high");
    if (reds.length === 0) toast("No red-folder events found in that screenshot.");
    setExtracted({ events: reds, all: res.events });
  };

  const saveExtracted = async () => {
    const res = await saveRedFolders(extracted.events);
    if (!res.success) return toast.error(res.error.message, { duration: 9000 });

    // only when you say the screenshot was the FULL day do those days count as "checked"
    if (fullDay) {
      const days = extracted.all.map((e) => e.event_date);
      const mk = await markDaysChecked(days, "screenshot");
      if (!mk.success) toast.error(mk.error.message, { duration: 9000 });
    }
    toast.success(
      `${res.saved} red folder${res.saved === 1 ? "" : "s"} saved to your database.${
        res.skipped ? ` (${res.skipped} skipped: bad date/currency)` : ""
      }`
    );
    setExtracted(null);
    setFile(null);
    setPreview(null);
    setFullDay(false);
    setRange("all"); // the screenshot may be of past days — show everything just saved
    afterSave();
  };

  const remove = async (e) => {
    const res = await deleteRedFolder(e.id);
    if (!res.success) return toast.error(res.error.message);
    setSaved((list) => list.filter((x) => x.id !== e.id));
    radar.reload();
  };

  /* ---- alerts permission ---- */
  const enableAlerts = async () => {
    if (typeof Notification === "undefined") return;
    const p = await Notification.requestPermission();
    setNotifPerm(p);
    if (p === "granted") new Notification("News alerts are on", { body: "You'll be warned before red-folder news." });
  };

  /* ---- views ---- */
  const currencies = useMemo(() => ["ALL", ...new Set(saved.map((e) => e.currency))], [saved]);

  const visible = useMemo(() => {
    const weekEnd = shiftDay(today, 7);
    return saved.filter((e) => {
      if (currency !== "ALL" && e.currency !== currency) return false;
      if (range === "today") return e.event_date === today;
      if (range === "week") return e.event_date >= today && e.event_date <= weekEnd;
      return true;
    });
  }, [saved, currency, range, today]);

  const byDay = useMemo(() => {
    const map = new Map();
    visible.forEach((e) => map.set(e.event_date, [...(map.get(e.event_date) || []), e]));
    return [...map.entries()];
  }, [visible]);

  const todayReds = saved.filter((e) => e.event_date === today);
  const affectedBy = (e) =>
    radar.ideas.filter((i) => pairCurrencies(i.pair).includes(e.currency)).map((i) => i.pair.toUpperCase());

  const typedStatus = typedPair.trim() ? radar.statusFor(typedPair) : null;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* ===== Header ===== */}
      <section className="rounded-card bg-panel p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-extrabold text-ink">News Warning · Trade Safety</h1>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Red-folder news is matched to the currencies in your Traders Ideas. You are told when to wait, when the
              entry is allowed, and when it is safe. Times are Tanzania time (EAT).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => syncLive("this")}
              disabled={syncing}
              className="inline-flex items-center gap-2 rounded-full bg-pill px-5 py-2.5 text-sm font-semibold text-pillink disabled:opacity-60"
            >
              {syncing ? <Loader2 size={16} className="animate-spin" /> : <CloudDownload size={16} />}
              Sync from Forex Factory
            </button>
            <button
              onClick={() => syncLive("next")}
              disabled={syncing}
              className="rounded-full bg-panel2 px-4 py-2.5 text-sm font-semibold text-ink hover:bg-tint disabled:opacity-60"
            >
              Next week
            </button>
          </div>
        </div>

        {/* database + alerts status */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
          {db === null ? (
            <span className="rounded-full bg-panel2 px-3 py-1 text-muted">Checking database…</span>
          ) : db.ok ? (
            <span className="rounded-full bg-long/15 px-3 py-1 text-long">
              Database ready · {db.count} red folder{db.count === 1 ? "" : "s"} saved
            </span>
          ) : (
            <span className="rounded-full bg-short/15 px-3 py-1 text-short">Database not ready</span>
          )}
          {notifPerm === "granted" ? (
            <span className="rounded-full bg-long/15 px-3 py-1 text-long">Alerts on</span>
          ) : notifPerm === "unsupported" ? (
            <span className="rounded-full bg-panel2 px-3 py-1 text-muted">Pop-up alerts not supported here</span>
          ) : (
            <button
              onClick={enableAlerts}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3 py-1 text-onaccent"
            >
              <BellRing size={13} /> Enable pop-up alerts
            </button>
          )}
          <span className="text-muted">On-screen alerts + a beep work while the app is open.</span>
        </div>

        {db && !db.ok && (
          <div className="mt-3 rounded-2xl border border-short/40 bg-short/10 p-4 text-sm text-ink">
            <p className="font-bold text-short">Nothing can be saved yet</p>
            <p className="mt-1">{db.message}</p>
            <p className="mt-1 text-muted">
              The script is in your project folder: <b>supabase_news_setup.sql</b>. Paste all of it in Supabase → SQL
              Editor → Run, then press Re-check.
            </p>
            <button onClick={refreshDb} className="mt-2 rounded-full bg-pill px-4 py-1.5 text-xs font-semibold text-pillink">
              Re-check
            </button>
          </div>
        )}
      </section>

      {/* ===== Your ideas right now ===== */}
      <section className="rounded-card bg-panel p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-ink">Your ideas right now</h2>
          <Link to="/dashboard/tradersidea" className="text-xs font-semibold text-accent hover:underline">
            Add a Traders Idea →
          </Link>
        </div>
        <div className="mt-3 space-y-3">
          {radar.loading ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : radar.ideaStatuses.length === 0 ? (
            <p className="text-sm text-muted">
              No ideas from the last 14 days. Add one in Traders Ideas and it shows up here by itself.
            </p>
          ) : (
            radar.ideaStatuses.map(({ idea, status }) => (
              <StatusCard key={idea.id} pair={idea.pair} signal={idea.signal} status={status} />
            ))
          )}
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <label className="text-sm font-bold text-ink" htmlFor="pairCheck">
            Check any pair
          </label>
          <input
            id="pairCheck"
            value={typedPair}
            onChange={(e) => setTypedPair(e.target.value)}
            placeholder="e.g. XAUUSD, EURUSD, US30"
            className="mt-2 w-full rounded-xl border border-line bg-panel2 px-3 py-2 text-sm text-ink outline-none focus:border-accent sm:w-72"
          />
          {typedStatus && (
            <div className="mt-3">
              <StatusCard pair={typedPair.trim()} status={typedStatus} />
            </div>
          )}
        </div>
      </section>

      {/* ===== Today's red folders ===== */}
      <section className={`rounded-card p-5 shadow-card sm:p-6 ${todayReds.length ? "bg-short/10" : "bg-panel"}`}>
        <h2 className="text-base font-extrabold text-ink">
          Today ({today}): {todayReds.length} red folder{todayReds.length === 1 ? "" : "s"}
        </h2>
        {todayReds.length === 0 ? (
          <p className="mt-1 text-sm text-muted">
            {radar.todayChecked
              ? "Today was checked: there is no red-folder news. Pairs show SAFE TO TRADE."
              : "Nothing saved for today. Sync from Forex Factory, or upload a screenshot."}
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {todayReds.map((e) => (
              <EventRow key={e.id} e={e} now={now} affected={affectedBy(e)} />
            ))}
          </ul>
        )}
      </section>

      {/* ===== Screenshot ===== */}
      <section className="rounded-card bg-panel p-5 shadow-card sm:p-6">
        <h2 className="text-base font-extrabold text-ink">Add from a screenshot (free)</h2>
        <div className="mt-3 rounded-2xl border-2 border-dashed border-line p-4">
          {!preview ? (
            <button
              onClick={() => fileInput.current?.click()}
              className="flex w-full flex-col items-center gap-2 py-4 text-muted hover:text-ink"
            >
              <ImageUp size={26} />
              <span className="text-sm font-semibold">Upload or paste (Ctrl+V) a Forex Factory screenshot</span>
              <span className="text-xs">Read on your computer — no key, no bill. Include the folder icons in the picture.</span>
            </button>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row">
              <img src={preview} alt="Calendar screenshot" className="max-h-56 rounded-xl object-contain sm:w-1/2" />
              <div className="flex flex-1 flex-col justify-center gap-2">
                <button
                  onClick={readScreenshot}
                  disabled={reading}
                  className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-onaccent disabled:opacity-60"
                >
                  {reading && <Loader2 size={16} className="animate-spin" />}
                  {reading ? `Reading screenshot… ${progress}%` : "Read red folders"}
                </button>
                <button
                  onClick={() => {
                    setFile(null);
                    setPreview(null);
                    setExtracted(null);
                  }}
                  className="inline-flex items-center justify-center gap-1 rounded-full bg-panel2 px-5 py-2 text-sm font-semibold text-muted"
                >
                  <X size={14} /> Remove
                </button>
              </div>
            </div>
          )}
          <input ref={fileInput} type="file" accept="image/*" className="hidden" onChange={(e) => pickFile(e.target.files?.[0])} />
        </div>

        {extracted && extracted.events.length > 0 && (
          <div className="mt-4 space-y-2">
            <p className="text-sm font-bold text-ink">
              Found {extracted.events.length} red folder{extracted.events.length === 1 ? "" : "s"} — check the dates,
              times and names (you can edit them), then save:
            </p>
            <ul className="space-y-2">
              {extracted.events.map((e, i) => {
                const edit = (patch) =>
                  setExtracted((x) => ({ ...x, events: x.events.map((r, idx) => (idx === i ? { ...r, ...patch } : r)) }));
                const inputCls =
                  "rounded-lg border border-line bg-panel px-2 py-1.5 text-sm text-ink outline-none focus:border-accent";
                return (
                  <li key={i} className="flex flex-wrap items-center gap-2 rounded-2xl bg-panel2 px-3 py-2.5">
                    <input type="date" value={e.event_date} onChange={(ev) => edit({ event_date: ev.target.value })} className={inputCls} />
                    <input type="time" value={e.event_time} onChange={(ev) => edit({ event_time: ev.target.value })} className={inputCls} />
                    <span className="rounded-md bg-short px-2 py-0.5 text-xs font-bold text-white">{e.currency}</span>
                    <input value={e.title} onChange={(ev) => edit({ title: ev.target.value })} className={`${inputCls} min-w-0 flex-1`} />
                    <button
                      onClick={() => setExtracted((x) => ({ ...x, events: x.events.filter((_, idx) => idx !== i) }))}
                      aria-label="Drop this one"
                      className="rounded-full p-2 text-muted hover:bg-short/10 hover:text-short"
                    >
                      <X size={16} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <label className="flex items-start gap-2 text-sm text-ink">
              <input type="checkbox" checked={fullDay} onChange={(e) => setFullDay(e.target.checked)} className="mt-1" />
              <span>
                This screenshot shows the <b>whole day's</b> calendar. Mark these days as checked, so a pair with no red
                news on them shows <b>SAFE TO TRADE</b>.
              </span>
            </label>
            <button
              onClick={saveExtracted}
              className="inline-flex items-center gap-2 rounded-full bg-long px-5 py-2.5 text-sm font-semibold text-white"
            >
              <Check size={16} /> Save to my database
            </button>
          </div>
        )}
      </section>

      {/* ===== Saved ===== */}
      <section className="rounded-card bg-panel p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-ink">Saved red folders</h2>
          <div className="flex flex-wrap gap-1.5">
            {[
              ["today", "Today"],
              ["week", "Next 7 days"],
              ["all", "Last 14 days + upcoming"],
            ].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setRange(k)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${range === k ? "bg-pill text-pillink" : "bg-panel2 text-muted"}`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {currencies.map((c) => (
            <button
              key={c}
              onClick={() => setCurrency(c)}
              className={`rounded-full px-3 py-1 text-xs font-bold ${currency === c ? "bg-short text-white" : "bg-panel2 text-muted"}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-5">
          {loading ? (
            <p className="text-sm text-muted">Loading…</p>
          ) : byDay.length === 0 ? (
            <p className="text-sm text-muted">No red-folder news in this view.</p>
          ) : (
            byDay.map(([day, list]) => (
              <div key={day}>
                <p className="mb-2 text-sm font-bold text-ink">
                  {dayLabel(day)} {day === today && <span className="ml-1 text-accent">· Today</span>}
                </p>
                <ul className="space-y-2">
                  {list.map((e) => (
                    <EventRow key={e.id} e={e} now={now} onDelete={remove} />
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
