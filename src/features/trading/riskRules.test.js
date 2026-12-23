import {
  ideaCap, entryRisk, sizeError, validateEntry, newsLocks, pnlFromExit, netOf, lotEstimate, accountStats,
} from "./riskRules";

const funded = { id: "f", type: "funded", size: 2000 };
const first = { id: "t1", status: "open", risk_usd: 10, entry_price: 2400, stop_loss: 2390, entry_no: 1 };
const form = {
  pair: "XAUUSD", date: "2026-12-23", signal: "Buy", status: "open",
  risk_usd: 10, entry_price: 2408, stop_loss: 2390, confirmed: true,
};

test("funded: 0.5% per entry, 1% per idea", () => {
  expect(entryRisk("funded", 2000)).toBe(10);
  expect(ideaCap("funded", 2000)).toBe(20);
  expect(ideaCap("funded", 100000)).toBe(1000);
});

test("personal tiers", () => {
  expect([20, 50, 100, 200, 1000].map((s) => ideaCap("personal", s))).toEqual([1, 2, 4, 10, 10]);
  expect(ideaCap("personal", 75)).toBe(2);
  expect(ideaCap("personal", 10)).toBe(0.5);
  expect(entryRisk("personal", 20)).toBe(0.5);
  expect(sizeError("personal", 1001)).toMatch(/limited/);
  expect(sizeError("personal", 1000)).toBeNull();
});

test("add-on is allowed in profit with confirmation", () => {
  expect(validateEntry({ account: funded, form, siblings: [first] })).toEqual([]);
});

test("add-on is blocked when not in profit, unconfirmed, over cap, or third", () => {
  const run = (f, siblings = [first]) => validateEntry({ account: funded, form: { ...form, ...f }, siblings }).join(" ");
  expect(run({ entry_price: 2395 })).toMatch(/Only add in profit/);
  expect(run({ confirmed: false })).toMatch(/Confirm/);
  expect(run({ risk_usd: 10.01 })).toMatch(/Over your limit/);
  expect(run({}, [{ ...first, status: "closed" }])).toMatch(/closed/);
  expect(run({ risk_usd: 1 }, [first, { ...first, risk_usd: 5 }])).toMatch(/both entries/);
});

test("sell side stop and target direction", () => {
  const f = { ...form, signal: "Sell", entry_price: 2400, stop_loss: 2390 };
  expect(validateEntry({ account: funded, form: f }).join(" ")).toMatch(/above the entry/);
});

test("P&L from exit price, buy and sell", () => {
  expect(pnlFromExit({ risk: 10, entry: 2400, stop: 2390, exit: 2430 })).toBe(30);
  expect(pnlFromExit({ risk: 10, entry: 2400, stop: 2410, exit: 2380 })).toBe(20);
  expect(pnlFromExit({ risk: 10, entry: 2400, stop: 2390, exit: 2390 })).toBe(-10);
});

test("old rows keep gain minus risk; open trades count as zero", () => {
  expect(netOf({ gain_usd: 40, risk_usd: 25 })).toBe(15);
  expect(netOf(first)).toBe(0);
  const s = accountStats(funded, [first, { status: "closed", pnl_usd: 30 }]);
  expect([s.balance, s.openRisk, s.winRate]).toEqual([2030, 10, 100]);
});

test("lot estimate warns when the minimum lot is too big", () => {
  expect(lotEstimate({ pair: "XAUUSD", risk: 10, entry: 2400, stop: 2395 }).lots).toBe(0.02);
  expect(lotEstimate({ pair: "XAUUSD", risk: 0.5, entry: 2400, stop: 2395 })).toEqual({ lots: 0, minLotRisk: 5 });
  expect(lotEstimate({ pair: "US30", risk: 10, entry: 1, stop: 2 })).toBeNull();
});

test("an older trade can be edited and linked without prices", () => {
  const old = { risk_usd: 25, gain_usd: 40 };
  const f = { pair: "XAUUSD", date: "2026-01-05", risk_usd: 25, status: "closed", pnl_usd: 15 };
  expect(validateEntry({ account: funded, form: f, previous: old })).toEqual([]);
});

test("prices are optional", () => {
  const f = { pair: "XAUUSD", date: "2026-12-23", status: "open", risk_usd: 10, entry_price: "", stop_loss: "" };
  expect(validateEntry({ account: funded, form: f })).toEqual([]);
});

test("one entry cannot take more than 0.5%", () => {
  expect(validateEntry({ account: funded, form: { ...form, risk_usd: 20 } }).join(" ")).toMatch(/at most/);
});

test("news lock covers pending and unchecked news only", () => {
  expect(["wait", "caution", "nodata", "after", "safe"].map(newsLocks)).toEqual([true, true, true, false, false]);
});
