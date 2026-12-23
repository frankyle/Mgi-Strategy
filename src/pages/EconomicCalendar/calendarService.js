// calendarService.js — everything the news calendar needs from the outside world:
// live Forex Factory feed, screenshot reading, and the saved red folders in Supabase.
import { supabase } from "../../supabaseClient";
import { toUserTime, todayEAT } from "../../utils/newsRisk";
import { readCalendarImageFree } from "../../utils/calendarOcr";

// Turn Supabase's technical errors into something that says what to do.
const explain = (error) => {
  const msg = error?.message || String(error);
  const code = error?.code;
  if (code === "42P01" || code === "PGRST205" || /schema cache|does not exist/i.test(msg)) {
    return "The news tables are missing in Supabase. Open Supabase > SQL Editor, run supabase_news_setup.sql, then try again.";
  }
  if (code === "42501" || /row-level security|permission denied/i.test(msg)) {
    return "Supabase blocked the save (permissions). Run supabase_news_setup.sql again — it re-applies the policies and grants.";
  }
  if (code === "42P10" || /no unique or exclusion constraint/i.test(msg)) {
    return "The news table is missing its unique key. Run supabase_news_setup.sql again.";
  }
  if (/JWT|not signed in|Auth session/i.test(msg)) return "You are signed out. Sign in again, then retry.";
  return code ? `${msg} [${code}]` : msg;
};

const fail = (error) => {
  console.error("Calendar error:", error);
  return { success: false, error: { message: explain(error) } };
};

const clean = (v) => (v == null ? "" : String(v).trim());

// ---------- Live from Forex Factory (via /api/economic-calendar) ----------
export async function fetchLiveCalendar(week = "this") {
  try {
    const res = await fetch(`/api/economic-calendar?week=${week}`);
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return fail(body.error || `Calendar request failed (${res.status}).`);

    const events = (body.events || [])
      .map((e) => {
        const when = toUserTime(e.date);
        if (!when) return null;
        return {
          ...when,
          currency: clean(e.currency).toUpperCase(),
          title: clean(e.title),
          impact: e.impact,
          forecast: clean(e.forecast),
          previous: clean(e.previous),
          actual: clean(e.actual),
          source: "forexfactory",
        };
      })
      .filter(Boolean);

    return { success: true, events };
  } catch (err) {
    return fail(err);
  }
}

// ---------- Screenshot (free: OCR + folder colours, all inside the browser) ----------
export async function readCalendarScreenshot(file, onProgress) {
  try {
    const events = await readCalendarImageFree(file, todayEAT(), onProgress);
    return { success: true, events };
  } catch (err) {
    return fail(err);
  }
}

// ---------- Saved red folders (Supabase: news_events) ----------
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const addDays = (iso, n) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export async function saveRedFolders(events) {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return fail("Not signed in.");

    // keep only real red folders with a valid date, and remove duplicates
    // (two identical rows in one save would make Postgres reject the whole batch)
    const seen = new Map();
    let skipped = 0;
    events
      .filter((e) => e.impact === "high")
      .forEach((e) => {
        const row = {
          user_id: user.id,
          event_date: clean(e.event_date),
          event_time: clean(e.event_time),
          currency: clean(e.currency).toUpperCase(),
          title: clean(e.title),
          impact: "high",
          forecast: clean(e.forecast) || null,
          previous: clean(e.previous) || null,
          actual: clean(e.actual) || null,
          source: e.source || "forexfactory",
        };
        if (!DATE_RE.test(row.event_date) || !/^[A-Z]{3}$/.test(row.currency) || !row.title) {
          skipped += 1;
          return;
        }
        seen.set(`${row.event_date}|${row.event_time}|${row.currency}|${row.title}`, row);
      });
    const rows = [...seen.values()];
    if (rows.length === 0) return { success: true, saved: 0, skipped };

    const { data, error } = await supabase
      .from("news_events")
      .upsert(rows, { onConflict: "user_id,event_date,event_time,currency,title" })
      .select("id");
    if (error) return fail(error);

    // Don't trust "no error": make sure Supabase really stored the rows.
    if (!data || data.length === 0) {
      return fail("Supabase accepted the request but saved nothing. Run supabase_news_setup.sql (policies) and try again.");
    }
    return { success: true, saved: data.length, skipped };
  } catch (err) {
    return fail(err);
  }
}

export async function getRedFolders({ from, to, currencies } = {}) {
  try {
    let q = supabase
      .from("news_events")
      .select("*")
      .eq("impact", "high")
      .order("event_date", { ascending: true })
      .order("event_time", { ascending: true })
      .limit(1000);
    if (from) q = q.gte("event_date", from);
    if (to) q = q.lte("event_date", to);
    if (currencies?.length) q = q.in("currency", currencies);

    const { data, error } = await q;
    if (error) return fail(error);
    return { success: true, data: data || [] };
  } catch (err) {
    return fail(err);
  }
}

export async function deleteRedFolder(id) {
  const { error } = await supabase.from("news_events").delete().eq("id", id);
  return error ? fail(error) : { success: true };
}

// ---------- Days that were fully checked (news_days_checked) ----------
// "Safe to trade" is only allowed for a day listed here, so a day that was
// never synced can't look like a quiet day.
export async function markDaysChecked(days, source = "forexfactory") {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return fail("Not signed in.");
    const rows = [...new Set(days)]
      .filter((d) => DATE_RE.test(d))
      .map((day) => ({ user_id: user.id, day, source, checked_at: new Date().toISOString() }));
    if (rows.length === 0) return { success: true };
    const { error } = await supabase.from("news_days_checked").upsert(rows, { onConflict: "user_id,day" });
    return error ? fail(error) : { success: true };
  } catch (err) {
    return fail(err);
  }
}

export async function getCheckedDays({ from, to } = {}) {
  try {
    let q = supabase.from("news_days_checked").select("day");
    if (from) q = q.gte("day", from);
    if (to) q = q.lte("day", to);
    const { data, error } = await q;
    if (error) return fail(error);
    return { success: true, days: new Set((data || []).map((r) => r.day)) };
  } catch (err) {
    return fail(err);
  }
}

// All days from the first to the last event of a live feed (Mon–Fri etc.)
export function daysCovered(events) {
  const dates = events.map((e) => e.event_date).filter((d) => DATE_RE.test(d)).sort();
  if (dates.length === 0) return [];
  const out = [];
  for (let d = dates[0]; d <= dates[dates.length - 1]; d = addDays(d, 1)) out.push(d);
  return out;
}

// One call that does the whole live sync: fetch -> save red folders -> mark the days checked.
export async function syncFromForexFactory(week = "this") {
  const live = await fetchLiveCalendar(week);
  if (!live.success) return live;
  const saved = await saveRedFolders(live.events);
  if (!saved.success) return saved;
  const marked = await markDaysChecked(daysCovered(live.events), "forexfactory");
  return {
    success: true,
    saved: saved.saved,
    days: daysCovered(live.events).length,
    checkedWarning: marked.success ? null : marked.error.message,
  };
}

// ---------- Is the database ready? ----------
export async function checkDatabase() {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { ok: false, message: "You are signed out." };
    const a = await supabase.from("news_events").select("id", { count: "exact", head: true });
    if (a.error) return { ok: false, message: explain(a.error) };
    const b = await supabase.from("news_days_checked").select("day", { count: "exact", head: true });
    if (b.error) return { ok: false, message: explain(b.error) };
    return { ok: true, count: a.count || 0 };
  } catch (err) {
    return { ok: false, message: explain(err) };
  }
}

// Quietly refresh this week's news in the background, at most every 30 minutes
// (Forex Factory limits how often the feed can be hit).
// Callers that arrive while a sync is running wait for it, so nobody reads the
// calendar before it has been saved.
let lastAutoSync = 0;
let syncing = Promise.resolve();
export function ensureFreshCalendar() {
  const now = Date.now();
  if (now - lastAutoSync >= 30 * 60 * 1000) {
    lastAutoSync = now;
    syncing = syncFromForexFactory("this");
  }
  return syncing;
}
