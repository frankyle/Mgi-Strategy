// riskRules.js — every money rule lives here. Change a number here and the
// whole app follows.

export const FUNDED = {
  defaultSize: 2000,
  presets: [2000, 5000, 10000, 20000, 25000, 50000, 100000],
  entryPct: 0.5, // each entry
  maxPct: 1, // total per idea (both entries together)
};

export const PERSONAL = {
  defaultSize: 100,
  maxSize: 1000,
  presets: [20, 50, 100, 200, 500, 1000],
  // [account size, most you may risk on ONE idea]. Sizes in between use the
  // tier below; above $200 the cap stays at the last tier.
  tiers: [
    [20, 1],
    [50, 2],
    [100, 4],
    [200, 10],
  ],
};

export const MAX_ENTRIES = 2;

// Trade-status levels (see newsRisk.js) where a new entry is locked until you
// accept the risk. "nodata" is included: unchecked news is not the same as none.
export const newsLocks = (level) => ["wait", "caution", "nodata"].includes(level);

export const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
export const num = (v) => (v === "" || v === null || v === undefined ? null : Number(v));

export function money(n, { sign = false } = {}) {
  const v = round2(n || 0);
  const s = Math.abs(v).toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(v) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${v < 0 ? "-" : sign && v > 0 ? "+" : ""}$${s}`;
}

/** Most you may risk on one idea, in dollars. */
export function ideaCap(type, size) {
  const s = Number(size) || 0;
  if (type === "funded") return round2((s * FUNDED.maxPct) / 100);
  const [smallest, smallestCap] = PERSONAL.tiers[0];
  if (s < smallest) return round2((s * smallestCap) / smallest);
  return PERSONAL.tiers.reduce((cap, [from, c]) => (s >= from ? c : cap), 0);
}

/** Suggested risk for a single entry: half of the idea cap. */
export function entryRisk(type, size) {
  if (type === "funded") return round2(((Number(size) || 0) * FUNDED.entryPct) / 100);
  return Math.floor((ideaCap(type, size) / MAX_ENTRIES) * 100) / 100;
}

export function sizeError(type, size) {
  const s = Number(size);
  if (!(s > 0)) return "Enter the account size.";
  if (type === "personal" && s > PERSONAL.maxSize)
    return `Personal accounts are limited to ${money(PERSONAL.maxSize)} for now.`;
  return null;
}

// Rows saved before accounts existed have no status; they keep the old
// "gain minus risk" meaning so past numbers do not change.
export const isLegacy = (t) => !t.status;
export const isOpen = (t) => t.status === "open";
export function netOf(t) {
  if (isLegacy(t)) return (Number(t.gain_usd) || 0) - (Number(t.risk_usd) || 0);
  return isOpen(t) ? 0 : Number(t.pnl_usd) || 0;
}

/** Profit or loss implied by an exit price (negative stop distance works for sells). */
export function pnlFromExit({ risk, entry, stop, exit }) {
  const r = num(risk), e = num(entry), s = num(stop), x = num(exit);
  if ([r, e, s, x].some((v) => v === null || Number.isNaN(v)) || e === s) return null;
  return round2(((x - e) / (e - s)) * r);
}

export function rewardFor({ risk, entry, stop, target }) {
  const reward = pnlFromExit({ risk, entry, stop, exit: target });
  if (reward === null || reward <= 0) return null;
  return { reward, rr: round2(reward / Number(risk)) };
}

/** Entries already taken for this idea on this account. */
export const entriesFor = (trades, accountId, ideaId) =>
  trades
    .filter((t) => ideaId && t.account_id === accountId && String(t.idea_id) === String(ideaId))
    .sort((a, b) => a.entry_no - b.entry_no);

/**
 * All the reasons an entry may not be saved.
 * `siblings` are the OTHER entries of the same idea on the same account.
 * `previous` is the stored row when editing.
 */
export function validateEntry({ account, form, siblings = [], previous = null }) {
  const errors = [];
  const risk = num(form.risk_usd);
  const entry = num(form.entry_price);
  const stop = num(form.stop_loss);
  const target = num(form.take_profit);
  const buy = form.signal !== "Sell";

  if (!form.pair?.trim()) errors.push("Enter the pair.");
  if (!form.date) errors.push("Choose a date.");
  if (!(risk > 0)) errors.push("Enter how much you are risking.");
  // trades saved before accounts existed have no prices, and may stay that way

  const cap = ideaCap(account.type, account.size);
  const perEntry = entryRisk(account.type, account.size);
  const used = siblings.reduce((s, t) => s + (Number(t.risk_usd) || 0), 0);
  const raisingRisk = !previous || risk > Number(previous.risk_usd);
  if (risk > 0 && raisingRisk && round2(used + risk) > cap) {
    errors.push(
      `Over your limit: ${money(cap)} is the most for one idea on this account` +
        (used ? `, and ${money(used)} is already used.` : ".")
    );
  }

  if (raisingRisk && risk > perEntry) errors.push(`One entry can risk ${money(perEntry)} at most.`);

  if (entry !== null && stop !== null && (buy ? stop >= entry : stop <= entry))
    errors.push(`For a ${buy ? "buy" : "sell"}, the stop loss must be ${buy ? "below" : "above"} the entry.`);
  if (entry !== null && target !== null && (buy ? target <= entry : target >= entry))
    errors.push(`Take profit must be ${buy ? "above" : "below"} the entry.`);

  if (!previous) {
    if (siblings.length >= MAX_ENTRIES) errors.push("This idea already has both entries on this account.");
    const first = siblings[0];
    if (first) {
      if (!isOpen(first)) errors.push("The first entry is closed, so there is nothing to add to.");
      if (!form.confirmed) errors.push("Confirm that entry 1 is in profit and you have a new confirmation.");
      const firstEntry = num(first.entry_price);
      if (entry !== null && firstEntry !== null && (buy ? entry <= firstEntry : entry >= firstEntry))
        errors.push(`Only add in profit: entry 2 must be ${buy ? "above" : "below"} ${firstEntry}.`);
    }
  }

  if (form.status === "closed" && (num(form.pnl_usd) === null || Number.isNaN(num(form.pnl_usd))))
    errors.push("Enter the exit price or the profit / loss.");

  return errors;
}

// Standard contract sizes. Brokers differ, so the result is an estimate.
function contractSize(pair) {
  const p = (pair || "").toUpperCase().replace(/[^A-Z]/g, "");
  if (p === "XAUUSD" || p === "GOLD") return 100;
  if (p === "XAGUSD") return 5000;
  if (["EURUSD", "GBPUSD", "AUDUSD", "NZDUSD"].includes(p)) return 100000;
  return null;
}

/** Lot size that keeps the loss at `risk` if the stop is hit. */
export function lotEstimate({ pair, risk, entry, stop }) {
  const size = contractSize(pair);
  const r = num(risk), e = num(entry), s = num(stop);
  if (!size || !(r > 0) || e === null || s === null || e === s) return null;
  const perLot = Math.abs(e - s) * size;
  const lots = Math.floor((r / perLot) * 100 + 1e-6) / 100;
  return { lots, minLotRisk: round2(perLot * 0.01) };
}

export function accountStats(account, trades) {
  const open = trades.filter(isOpen);
  const closed = trades.filter((t) => !isOpen(t));
  const net = round2(closed.reduce((s, t) => s + netOf(t), 0));
  const wins = closed.filter((t) => netOf(t) > 0).length;
  const losses = closed.filter((t) => netOf(t) < 0).length;
  const size = Number(account?.size) || 0;
  const openRisk = round2(open.reduce((s, t) => s + (Number(t.risk_usd) || 0), 0));
  return {
    size,
    net,
    balance: round2(size + net),
    netPct: size ? round2((net / size) * 100) : 0,
    openRisk,
    openRiskPct: size ? round2((openRisk / size) * 100) : 0,
    openCount: open.length,
    closedCount: closed.length,
    wins,
    losses,
    winRate: wins + losses ? Math.round((wins / (wins + losses)) * 100) : null,
  };
}
