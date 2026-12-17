// NewsBell — the bell in the top bar. It also runs the news ALERTS while the app is open:
//   15 min before red news : "wait, don't enter"           (names the ideas it affects)
//   when it is released    : "news is out, don't chase"
//   30 min after           : "news has passed, you can take the entry"
// Each alert shows once as an on-screen message, a beep, and (if allowed) a system notification.
import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { Bell } from "lucide-react";
import toast from "react-hot-toast";
import useNewsRadar from "../../hooks/useNewsRadar";
import { minutesUntil, pairCurrencies, prettyTime, todayEAT } from "../../utils/newsRisk";

const FIRED_KEY = "mgi_news_alerts_fired_v1";

const readFired = (day) => {
  try {
    const raw = JSON.parse(localStorage.getItem(FIRED_KEY) || "null");
    if (raw && raw.day === day) return new Set(raw.keys);
  } catch {
    /* storage unavailable: fall through */
  }
  return new Set();
};
const writeFired = (day, set) => {
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify({ day, keys: [...set] }));
  } catch {
    /* ignore */
  }
};

function beep() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    /* sound is optional */
  }
}

function notify(title, body, tag) {
  toast(`${title}\n${body}`, {
    duration: 20000,
    icon: "🔔",
    style: { borderRadius: "18px", whiteSpace: "pre-line", maxWidth: "420px", textAlign: "left" },
  });
  beep();
  try {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, tag });
    }
  } catch {
    /* some mobile browsers block the constructor — the on-screen message still shows */
  }
}

export default function NewsBell() {
  const { events, ideas, ideaStatuses, now } = useNewsRadar({ withIdeas: true });

  // ---- alerts ----
  useEffect(() => {
    if (events.length === 0) return;
    const day = todayEAT(now);
    const fired = readFired(day);
    let changed = false;

    // one alert per currency + release time (CPI m/m, y/y, Core CPI… arrive together)
    const groups = new Map();
    events
      .filter((e) => e.event_date === day && e.event_time)
      .forEach((e) => {
        const k = `${e.currency}|${e.event_time}`;
        groups.set(k, [...(groups.get(k) || []), e]);
      });

    // currencies that still have news in the "stay out" window
    const hotCurrencies = new Set();
    groups.forEach((list) => {
      const m = minutesUntil(list[0], now);
      if (m != null && m <= 15 && m > -30) hotCurrencies.add(list[0].currency);
    });

    groups.forEach((list, k) => {
      const first = list[0];
      const m = minutesUntil(first, now);
      if (m == null) return;

      const affected = ideas.filter((i) => pairCurrencies(i.pair).includes(first.currency));
      const names = affected.map((i) => `${i.pair.toUpperCase()}${i.signal ? ` ${i.signal.toUpperCase()}` : ""}`).join(", ");
      const what = `${first.currency} ${first.title}${list.length > 1 ? ` (+${list.length - 1} more)` : ""}`;

      const send = (stage, title, body) => {
        const key = `${k}|${stage}`;
        if (fired.has(key)) return;
        fired.add(key);
        changed = true;
        notify(title, body, key);
      };

      if (m > 0 && m <= 15) {
        send(
          "pre",
          `⚠ Red news in ${m} min — ${first.currency}`,
          `${what} at ${prettyTime(first.event_time)}. ${
            names ? `Wait on: ${names}. Don't enter until it has passed.` : "None of your current ideas are affected."
          }`
        );
      } else if (m <= 0 && m >= -5) {
        send(
          "now",
          `🚨 ${first.currency} news is OUT`,
          `${what}. ${names ? `Don't chase the spike on ${names}. Wait about 30 minutes.` : "None of your current ideas are affected."}`
        );
      } else if (m <= -30 && m >= -60 && names && !hotCurrencies.has(first.currency)) {
        send(
          "clear",
          `✅ ${first.currency} news has passed`,
          `${what} came out ${Math.abs(m)} min ago. You can take the entry on ${names} if the setup and structure are still valid.`
        );
      }
    });

    if (changed) writeFired(day, fired);
  }, [events, ideas, now]);

  const waiting = ideaStatuses.filter((s) => s.status.level === "wait").length;

  return (
    <Link
      to="/dashboard/news-calendar"
      className="relative hidden h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-panel2 hover:text-ink sm:flex"
      aria-label="News warning"
      title={waiting ? `${waiting} idea${waiting === 1 ? "" : "s"} on hold for news` : "News warning"}
    >
      <Bell className="h-5 w-5" />
      {waiting > 0 && (
        <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-short px-1 text-[10px] font-bold text-white">
          {waiting}
        </span>
      )}
    </Link>
  );
}
