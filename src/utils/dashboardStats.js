// dashboardStats.js
import { netOf, isOpen } from "../features/trading/riskRules";
//
// Small, defensive helpers for the dashboard's top metric cards. Kept
// separate from PersonalAccount/FundedAccount's own tradeStats files since
// those assume every trade has a signal set — here we combine both books
// and can't guarantee that.

function monthKey(dateStr) {
  if (!dateStr) return null;
  return dateStr.slice(0, 7); // "YYYY-MM"
}

function isWithinLastDays(dateStr, days) {
  if (!dateStr) return false;
  const diff = Date.now() - new Date(dateStr).getTime();
  return diff >= 0 && diff <= days * 24 * 60 * 60 * 1000;
}

export function combineTrades(personalTrades = [], fundedTrades = []) {
  return [...personalTrades, ...fundedTrades];
}

export function calcNetProfit(trades) {
  return trades.reduce((sum, t) => sum + netOf(t), 0);
}

export function calcWinRate(trades) {
  const closed = trades.filter((t) => !isOpen(t));
  if (!closed.length) return 0;
  const wins = closed.filter((t) => netOf(t) > 0).length;
  return Math.round((wins / closed.length) * 100);
}

export function tradesForMonth(trades, offsetMonths = 0) {
  const d = new Date();
  d.setMonth(d.getMonth() + offsetMonths);
  const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  return trades.filter((t) => monthKey(t.date) === key);
}

export function setupsInLastDays(setups, days) {
  return setups.filter((s) => isWithinLastDays(s.created_at, days));
}

// percentage change from `previous` to `current`, null when there's nothing to compare against
export function percentChange(current, previous) {
  if (!previous) return null;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}

// Net P&L per week for the last `weeks` weeks (weeks start on Monday), plus the
// running total across that window. Feeds the dashboard's Performance chart.
export function weeklyCumulativePnl(trades, weeks = 8) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const thisMonday = new Date(today);
  thisMonday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  const buckets = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = new Date(thisMonday);
    start.setDate(thisMonday.getDate() - i * 7);
    buckets.push({
      start,
      weekly: 0,
      label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    });
  }

  trades.forEach((t) => {
    if (!t.date) return;
    const d = new Date(`${String(t.date).slice(0, 10)}T00:00:00`);
    if (Number.isNaN(d.getTime())) return;
    for (let i = buckets.length - 1; i >= 0; i -= 1) {
      if (d >= buckets[i].start) {
        buckets[i].weekly += netOf(t);
        break;
      }
    }
  });

  let running = 0;
  return buckets.map((b) => {
    running += b.weekly;
    return {
      label: b.label,
      weekly: Math.round(b.weekly * 100) / 100,
      total: Math.round(running * 100) / 100,
    };
  });
}
