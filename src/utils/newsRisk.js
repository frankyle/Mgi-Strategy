// newsRisk.js — turns a traded pair + a list of red-folder events into
// "which currencies does this trade touch" and "how careful should I be right now".

// All stored times are in Tanzania time (EAT, UTC+3, no daylight saving).
export const USER_TZ = "Africa/Dar_es_Salaam";
const USER_OFFSET = "+03:00";

const CODES = ["USD", "EUR", "GBP", "JPY", "AUD", "NZD", "CAD", "CHF", "CNY"];

// Instruments that aren't a plain 6-letter pair
const SPECIAL = {
  US30: ["USD"], DJI: ["USD"], DOW: ["USD"],
  NAS100: ["USD"], USTEC: ["USD"], NDX: ["USD"], US100: ["USD"],
  SPX500: ["USD"], US500: ["USD"], SPX: ["USD"],
  USOIL: ["USD"], WTI: ["USD"], UKOIL: ["USD", "GBP"], XTIUSD: ["USD"],
  GER40: ["EUR"], DE40: ["EUR"], DAX: ["EUR"], DAX40: ["EUR"], EU50: ["EUR"],
  UK100: ["GBP"], FTSE100: ["GBP"],
  JP225: ["JPY"], NIKKEI: ["JPY"], NI225: ["JPY"],
  AUS200: ["AUD"],
  DXY: ["USD"], USDX: ["USD"],
};

// Which currencies move this instrument? "XAUUSD" -> ["USD"], "EURUSD" -> ["EUR","USD"]
export function pairCurrencies(pair) {
  const p = String(pair || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!p) return [];

  for (const key of Object.keys(SPECIAL)) {
    if (p.startsWith(key)) return SPECIAL[key];
  }

  // metals and crypto are priced in the quote currency, which is almost always USD
  const base = p.slice(0, 3);
  if (["XAU", "XAG", "BTC", "ETH", "LTC", "XRP", "SOL"].includes(base)) {
    const quote = p.slice(3, 6);
    return CODES.includes(quote) ? [quote] : ["USD"];
  }

  const found = [];
  const a = p.slice(0, 3);
  const b = p.slice(3, 6);
  if (CODES.includes(a)) found.push(a);
  if (CODES.includes(b) && b !== a) found.push(b);
  return found;
}

// "2026-12-10" + "16:30" (EAT) -> Date
export function eventDateTime(date, time) {
  if (!date) return null;
  return new Date(`${date}T${time || "00:00"}:00${USER_OFFSET}`);
}

export function todayEAT(now = new Date()) {
  // en-CA gives YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: USER_TZ }).format(now);
}

// "16:30" -> "4:30 pm"
export function prettyTime(time) {
  if (!time) return "All day";
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "pm" : "am";
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}:${String(m).padStart(2, "0")} ${suffix}`;
}

// Turn a Forex Factory ISO timestamp into { event_date, event_time } in EAT
export function toUserTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: USER_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(d);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return {
    event_date: `${get("year")}-${get("month")}-${get("day")}`,
    event_time: `${get("hour")}:${get("minute")}`,
  };
}

// Where is this event relative to "now"?
//   imminent : starts within the next 60 min   -> don't open anything new
//   live     : released in the last 30 min     -> spike zone, wait for it to settle
//   settling : 30–120 min after release        -> news has passed, entry allowed if structure is clear
//   done     : more than 2 h ago
//   upcoming : later today / another day
export function eventStatus(event, now = new Date()) {
  const t = eventDateTime(event.event_date, event.event_time);
  if (!t) return "upcoming";
  if (!event.event_time) return "upcoming"; // all-day items have no release minute
  const minutes = (t.getTime() - now.getTime()) / 60000;
  if (minutes > 60) return "upcoming";
  if (minutes > 0) return "imminent";
  if (minutes > -30) return "live";
  if (minutes > -120) return "settling";
  return "done";
}

export const STATUS_META = {
  imminent: { label: "Starts soon", tone: "red" },
  live: { label: "Just released", tone: "red" },
  settling: { label: "News passed", tone: "amber" },
  upcoming: { label: "Upcoming", tone: "slate" },
  done: { label: "Done", tone: "green" },
};

// The "be careful" sentence for the banner
export function adviceFor(events, now = new Date()) {
  const statuses = events.map((e) => eventStatus(e, now));
  if (statuses.includes("live")) {
    return "Red-folder news just hit. Do NOT chase the spike — spreads and slippage are at their worst. Wait for the first 15–30 minutes to settle, then only take a trade once structure confirms.";
  }
  if (statuses.includes("imminent")) {
    return "Red-folder news is about to release. Stay out of new entries until it is out, and protect open trades (move to break-even or reduce size).";
  }
  if (statuses.includes("settling")) {
    return "News was recently released. Price is still settling — take the trade only after the news, once structure has re-formed.";
  }
  if (statuses.every((s) => s === "done")) {
    return "All red-folder news for this day is already out. Normal rules apply — just make sure structure is clear.";
  }
  return "Be careful with this trade. Don't enter before the news. Let it release, wait for the volatility to settle, then take the trade after the news if your setup is still valid.";
}


// minutes from now until the event (negative = already released)
export function minutesUntil(event, now = new Date()) {
  const t = eventDateTime(event.event_date, event.event_time);
  if (!t || !event.event_time) return null;
  return Math.round((t.getTime() - now.getTime()) / 60000);
}

export function inText(min) {
  const m = Math.abs(min);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}

// ---------------------------------------------------------------------------
// The one answer the app gives for an idea / pair, right now:
//   wait    : red news is about to hit or just hit        -> stay out
//   caution : red news still to come today                -> know the time
//   after   : news came out and has settled               -> take the entry if structure is clear
//   safe    : no red news for these currencies today      -> safe to trade
//   nodata  : the day was never synced/checked            -> can't say it is safe
//   unknown : pair not recognised
// "safe" is only returned when the day is known to be checked, so a missing
// sync can never look like a quiet day.
// ---------------------------------------------------------------------------
export function tradeStatus(pair, events, now = new Date(), todayChecked = false) {
  const currencies = pairCurrencies(pair);
  const label = currencies.join(" / ");
  if (currencies.length === 0) {
    return { level: "unknown", title: "Pair not recognised", detail: "Type a pair like EURUSD, XAUUSD or US30.", currencies, events: [] };
  }

  const today = todayEAT(now);
  const mine = events
    .filter((e) => e.event_date === today && currencies.includes(e.currency))
    .sort((a, b) => (a.event_time || "").localeCompare(b.event_time || ""))
    .map((e) => ({ ...e, status: eventStatus(e, now), minutes: minutesUntil(e, now) }));

  const timed = mine.filter((e) => e.event_time);
  const hot = timed.filter((e) => e.status === "live" || e.status === "imminent");
  const later = timed.filter((e) => e.status === "upcoming");
  const settling = timed.filter((e) => e.status === "settling");

  if (hot.length) {
    const e = hot[0];
    const when = e.minutes > 0 ? `starts in ${inText(e.minutes)} (${prettyTime(e.event_time)})` : `was released ${inText(e.minutes)} ago`;
    return {
      level: "wait",
      title: "WAIT — red news",
      detail: `${e.currency} ${e.title} ${when}. Stay out of new entries. Take the trade only after the news has passed and structure has re-formed.`,
      currencies,
      events: mine,
    };
  }
  if (later.length) {
    const e = later[0];
    return {
      level: "caution",
      title: "NEWS LATER TODAY",
      detail: `${e.currency} ${e.title} at ${prettyTime(e.event_time)} (in ${inText(e.minutes)}). Don't enter close to it — wait until about 30 min after it is out.`,
      currencies,
      events: mine,
    };
  }
  if (settling.length) {
    const e = settling[settling.length - 1];
    return {
      level: "after",
      title: "NEWS PASSED — TAKE ENTRY",
      detail: `${e.currency} ${e.title} came out ${inText(e.minutes)} ago and has settled. You can take your entry now if the setup and structure are still valid.`,
      currencies,
      events: mine,
    };
  }
  if (mine.length === 0 && !todayChecked) {
    return {
      level: "nodata",
      title: "NO NEWS DATA",
      detail: `Today's news hasn't been synced, so I can't say ${label} is safe. Sync from Forex Factory first.`,
      currencies,
      events: mine,
    };
  }
  return {
    level: "safe",
    title: "SAFE TO TRADE",
    detail:
      mine.length === 0
        ? `No red-folder news for ${label} today. Normal rules apply.`
        : `All red-folder news for ${label} is already out. Normal rules apply.`,
    currencies,
    events: mine,
  };
}

export const LEVEL_STYLE = {
  wait: { chip: "bg-short/15 text-short", card: "border-short/40 bg-short/10", dot: "bg-short", short: "WAIT" },
  caution: { chip: "bg-amber-500/15 text-amber-600", card: "border-amber-500/40 bg-amber-500/10", dot: "bg-amber-500", short: "NEWS LATER" },
  after: { chip: "bg-accent/15 text-accent", card: "border-accent/40 bg-accent/10", dot: "bg-accent", short: "TAKE ENTRY" },
  safe: { chip: "bg-long/15 text-long", card: "border-long/40 bg-long/10", dot: "bg-long", short: "SAFE" },
  nodata: { chip: "bg-panel2 text-muted", card: "border-line bg-panel2", dot: "bg-muted", short: "NO DATA" },
  unknown: { chip: "bg-panel2 text-muted", card: "border-line bg-panel2", dot: "bg-muted", short: "—" },
};
