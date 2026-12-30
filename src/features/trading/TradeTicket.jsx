// TradeTicket — take a new entry, or edit / close an existing one.
// Order: account type → account → entry details.
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, Plus, RefreshCw } from "lucide-react";
import AccountForm from "./AccountForm";
import NewsGate from "./NewsGate";
import FactorChecklist from "./FactorChecklist";
import { factorSummary } from "./factors";
import useNewsRadar from "../../hooks/useNewsRadar";
import { fetchPrice } from "./priceService";
import { Chip, Field, Modal, inputCls } from "./ui";
import {
  MAX_ENTRIES, entriesFor, entryRisk, ideaCap, lotEstimate, money, newsLocks, num, pnlFromExit,
  rewardFor, round2, validateEntry,
} from "./riskRules";
import { saveTrade } from "./tradingService";
import { OPEN_FROM, OPEN_UNTIL, withinTradingHours } from "./tradingHours";

const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
const str = (v) => (v === null || v === undefined ? "" : String(v));

export default function TradeTicket({ idea, trade, accounts, trades, initialAccount, onClose, onSaved, onAccountsChanged }) {
  const startType = trade?.type || initialAccount?.type || "funded";
  const [type, setType] = useState(startType);
  const [accountId, setAccountId] = useState(
    trade?.account_id || initialAccount?.id || accounts.find((a) => a.type === startType)?.id || null
  );
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  // starts from what was saved on the idea; confirmed again before entering
  const [factors, setFactors] = useState(idea?.journal?.factors);
  const [factorsChecked, setFactorsChecked] = useState(false);
  const [form, setForm] = useState({
    date: trade?.date || today(),
    pair: trade?.pair || idea?.pair || "",
    signal: trade?.signal || idea?.signal || "Buy",
    entry_price: str(trade?.entry_price),
    stop_loss: str(trade?.stop_loss),
    take_profit: str(trade?.take_profit),
    risk_usd: trade ? str(trade.risk_usd) : "", // "" = use the suggested amount
    status: trade ? trade.status || "closed" : "open",
    exit_price: str(trade?.exit_price),
    pnl_usd: trade && !trade.status ? str(round2((trade.gain_usd || 0) - (trade.risk_usd || 0))) : str(trade?.pnl_usd),
    notes: trade?.notes || "",
    confirmed: false,
  });

  // ---- current market price fills the entry box until you type your own ----
  const [quote, setQuote] = useState({ state: "idle" });
  const [refresh, setRefresh] = useState(0);
  const typedPrice = useRef(false);
  const symbol = form.pair.trim().toUpperCase();

  useEffect(() => {
    if (trade || symbol.length < 3) return undefined;
    let live = true;
    if (!typedPrice.current) setForm((f) => ({ ...f, entry_price: "" }));
    setQuote({ state: "loading" });
    const timer = setTimeout(async () => {
      const res = await fetchPrice(symbol);
      if (!live) return;
      if (!res.success) return setQuote({ state: "error" });
      setQuote({ state: "ok", ...res });
      if (!typedPrice.current) setForm((f) => ({ ...f, entry_price: String(res.price) }));
    }, 400);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [symbol, trade, refresh]);

  // ---- news lock: only for a new entry taken now ----
  const radar = useNewsRadar({ withIdeas: false });
  const [acceptNews, setAcceptNews] = useState(false);
  useEffect(() => setAcceptNews(false), [symbol]);
  const checksNews = !trade && form.date >= today();
  let news = radar.statusFor(symbol);
  if (radar.error) news = { ...news, level: "nodata", title: "NO NEWS DATA", detail: "The news calendar could not be read." };
  const newsPending = checksNews && !!symbol && newsLocks(news.level);
  const newsBlocked = checksNews && (radar.loading || (newsPending && !acceptNews));

  // ---- time lock: same scope as the news lock, with no override ----
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 15000);
    return () => clearInterval(id);
  }, []);
  const hoursMessage = `New trades are only allowed from ${OPEN_FROM} to ${OPEN_UNTIL} (East Africa Time).`;
  const timeBlocked = checksNews && !withinTradingHours();

  const account = accounts.find((a) => a.id === accountId && a.type === type) || null;
  const ideaId = trade ? trade.idea_id : idea?.id;
  const siblings = account ? entriesFor(trades, account.id, ideaId).filter((t) => t.id !== trade?.id) : [];
  const first = !trade ? siblings[0] : null;
  const isAddOn = !!first;

  const cap = account ? ideaCap(account.type, account.size) : 0;
  const used = round2(siblings.reduce((s, t) => s + (Number(t.risk_usd) || 0), 0));
  const left = round2(Math.max(cap - used, 0));
  const suggested = account ? Math.min(entryRisk(account.type, account.size), left) : 0;

  const sharedStop = isAddOn && first.stop_loss != null;
  // the second entry always shares the first entry's stop loss
  const view = {
    ...form,
    risk_usd: form.risk_usd === "" && !trade ? str(suggested) : form.risk_usd,
    stop_loss: sharedStop ? str(first.stop_loss) : form.stop_loss,
  };
  const errors = account ? validateEntry({ account, form: view, siblings, previous: trade }) : [];
  const risk = num(view.risk_usd) || 0;
  const reward = rewardFor({ risk, entry: view.entry_price, stop: view.stop_loss, target: view.take_profit });
  const lots = lotEstimate({ pair: view.pair, risk, entry: view.entry_price, stop: view.stop_loss });
  const pct = (v) => (account ? `${round2((v / account.size) * 100)}%` : "");
  const full = !trade && siblings.length >= MAX_ENTRIES;

  const set = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (["exit_price", "risk_usd", "entry_price", "stop_loss"].includes(key)) {
        const p = pnlFromExit({
          risk: next.risk_usd || suggested,
          entry: next.entry_price,
          stop: sharedStop ? first.stop_loss : next.stop_loss,
          exit: next.exit_price,
        });
        if (p !== null) next.pnl_usd = String(p);
      }
      return next;
    });
  };

  const pickType = (t) => {
    setType(t);
    setAccountId(accounts.find((a) => a.type === t)?.id || null);
    setCreating(false);
    setForm((f) => ({ ...f, risk_usd: "", confirmed: false }));
  };

  const submit = async () => {
    if (checksNews && !withinTradingHours()) return toast.error(hoursMessage);
    if (errors.length) return toast.error(errors[0]);
    if (!trade && !factorsChecked) return toast.error("Confirm the entry factors first.");
    if (newsBlocked) return toast.error("Red news is not out yet. Wait, or switch on the risk button.");
    const event = news.events.find((e) => e.status !== "done" && e.status !== "settling");
    const flag =
      newsPending && acceptNews
        ? `[Traded before news${event ? `: ${event.currency} ${event.title}` : " (not checked)"}] `
        : "";
    setBusy(true);
    const closed = view.status === "closed";
    const pnl = closed ? num(view.pnl_usd) : null;
    const pair = view.pair.trim().toUpperCase();
    const res = await saveTrade(
      account.type,
      {
        account_id: account.id,
        idea_id: ideaId ? String(ideaId) : null,
        entry_no: trade?.entry_no || (siblings.some((s) => s.entry_no === 1) ? 2 : 1),
        date: view.date,
        day: new Date(`${view.date}T00:00:00`).toLocaleDateString("en-US", { weekday: "long" }),
        pair,
        signal: view.signal,
        entry_price: num(view.entry_price),
        stop_loss: num(view.stop_loss),
        take_profit: num(view.take_profit),
        exit_price: closed ? num(view.exit_price) : null,
        risk_usd: num(view.risk_usd),
        gain_usd: pnl > 0 ? pnl : 0,
        risk_pips: trade?.risk_pips || 0,
        gain_pips: trade?.gain_pips || 0,
        status: view.status,
        pnl_usd: pnl,
        notes: ((trade ? "" : factorSummary(factors)) + flag + view.notes).trim() || null,
      },
      trade?.id
    );
    // one stop loss for the whole idea: moving it moves the other entry too
    if (res.success && trade && num(view.stop_loss) !== num(trade.stop_loss)) {
      for (const other of siblings.filter((s) => s.status === "open")) {
        const synced = await saveTrade(other.type, { stop_loss: num(view.stop_loss) }, other.id);
        if (!synced.success) toast.error(synced.error.message);
      }
    }
    setBusy(false);
    if (!res.success) return toast.error(res.error.message);
    toast.success(trade ? "Trade updated" : `Entry added to ${account.name}`);
    onSaved();
  };

  const list = accounts.filter((a) => a.type === type);

  return (
    <Modal
      title={trade ? "Edit trade" : isAddOn ? "Add entry 2" : "Take a trade"}
      subtitle={view.pair ? `${view.pair.toUpperCase()} · ${view.signal}` : "New trade"}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className="rounded-full px-4 py-2.5 text-sm font-bold text-muted">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={busy || !account || full || newsBlocked || timeBlocked}
            className="rounded-full bg-pill px-6 py-2.5 text-sm font-bold text-pillink disabled:opacity-40"
          >
            {trade ? "Save changes" : timeBlocked ? "Locked: time" : newsBlocked ? (radar.loading ? "Checking news…" : "Locked: news") : "Enter trade"}
          </button>
        </>
      }
    >
      {timeBlocked && (
        <p className="rounded-2xl bg-short/10 px-4 py-3 text-sm font-semibold text-short">{hoursMessage}</p>
      )}

      {/* 1. account type */}
      <div className="grid grid-cols-2 gap-1 rounded-full bg-panel2 p-1">
        {["funded", "personal"].map((t) => (
          <button
            key={t}
            type="button"
            disabled={!!trade}
            onClick={() => pickType(t)}
            className={`rounded-full py-2.5 text-sm font-bold capitalize transition ${
              type === t ? "bg-pill text-pillink" : "text-muted"
            }`}
          >
            {t} account
          </button>
        ))}
      </div>

      {/* 2. account */}
      {creating || !list.length ? (
        <AccountForm
          key={type}
          type={type}
          onCancel={list.length ? () => setCreating(false) : undefined}
          onSaved={async (a) => {
            await onAccountsChanged();
            setAccountId(a.id);
            setCreating(false);
          }}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {list.map((a) => (
            <Chip
              key={a.id}
              active={a.id === accountId}
              disabled={!!trade?.account_id}
              onClick={() => {
                setAccountId(a.id);
                setForm((f) => ({ ...f, risk_usd: "", confirmed: false }));
              }}
            >
              {a.name} · {money(a.size)}
            </Chip>
          ))}
          {!trade && (
            <Chip onClick={() => setCreating(true)}>
              <Plus size={14} className="mr-1 inline" />
              New
            </Chip>
          )}
        </div>
      )}

      {/* 3. entry */}
      {account && !creating && (full ? (
        <p className="rounded-2xl bg-tint px-4 py-3 text-sm font-semibold text-ink">
          Both entries for this idea are already on {account.name}. Edit them from the account page.
        </p>
      ) : (
        <>
          <div>
            <div className="flex justify-between text-xs font-semibold text-muted">
              <span>Risk on this idea</span>
              <span>
                {money(used + risk)} of {money(cap)} max
              </span>
            </div>
            <div className="mt-1.5 flex h-2.5 overflow-hidden rounded-full bg-panel2">
              <span className="bg-steel" style={{ width: `${Math.min((used / cap) * 100, 100)}%` }} />
              <span
                className={used + risk > cap + 0.001 ? "bg-short" : "bg-accent"}
                style={{ width: `${Math.min((risk / cap) * 100, 100 - Math.min((used / cap) * 100, 100))}%` }}
              />
            </div>
          </div>

          {checksNews && (
            <NewsGate
              status={news}
              loading={radar.loading}
              pending={newsPending}
              accepted={acceptNews}
              onChange={setAcceptNews}
            />
          )}

          {!trade && (
            <>
              <FactorChecklist
                value={factors}
                onChange={(v) => {
                  setFactors(v);
                  setFactorsChecked(false);
                }}
              />
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-tint p-4 text-sm font-semibold text-ink">
                <input type="checkbox" className="mt-0.5 h-5 w-5" checked={factorsChecked} onChange={(e) => setFactorsChecked(e.target.checked)} />
                <span>I checked these factors on the chart.</span>
              </label>
            </>
          )}

          {isAddOn && (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-tint p-4 text-sm font-semibold text-ink">
              <input type="checkbox" checked={form.confirmed} onChange={set("confirmed")} className="mt-0.5 h-5 w-5" />
              <span>
                Entry 1{first.entry_price != null && ` (at ${first.entry_price})`} is in profit and I have another
                confirmation. Same stop loss{first.stop_loss != null && `: ${first.stop_loss}`}. If it is hit, both
                entries lose.
              </span>
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            {!idea && !trade?.idea_id && (
              <>
                <Field label="Pair">
                  <input className={inputCls} value={form.pair} placeholder="XAUUSD" onChange={set("pair")} />
                </Field>
                <Field label="Direction">
                  <select className={inputCls} value={form.signal} onChange={set("signal")}>
                    <option>Buy</option>
                    <option>Sell</option>
                  </select>
                </Field>
              </>
            )}
            <Field label="Date">
              <input type="date" className={inputCls} value={form.date} onChange={set("date")} />
            </Field>
            <Field
              label="Entry price (optional)"
              hint={
                trade ? null : quote.state === "loading" ? "Getting the current price…"
                : quote.state === "error" ? "No live price. Type it or leave it empty."
                : quote.state === "ok" ? `Market ${quote.price} at ${quote.time} · ${quote.source}` : null
              }
            >
              <input
                type="number"
                step="any"
                className={inputCls}
                value={form.entry_price}
                onChange={(e) => {
                  typedPrice.current = e.target.value !== "";
                  set("entry_price")(e);
                }}
              />
            </Field>
            <Field label={sharedStop ? "Stop loss (same as entry 1)" : "Stop loss (optional)"}>
              <input type="number" step="any" className={inputCls} value={view.stop_loss} disabled={sharedStop} onChange={set("stop_loss")} />
            </Field>
            <Field label="Take profit (optional)">
              <input type="number" step="any" className={inputCls} value={form.take_profit} onChange={set("take_profit")} />
            </Field>
            <Field label="Risk ($)" hint={risk ? `${pct(risk)} of account · ${money(entryRisk(account.type, account.size))} is the most for one entry` : null} className="col-span-2">
              <input type="number" step="0.01" className={inputCls} value={view.risk_usd} onChange={set("risk_usd")} />
            </Field>
          </div>

          {!trade && (
            <button
              type="button"
              onClick={() => {
                typedPrice.current = false;
                setRefresh((n) => n + 1);
              }}
              className="flex items-center gap-1.5 text-xs font-bold text-accent"
            >
              <RefreshCw size={13} /> Use current price
            </button>
          )}

          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              ["You risk", risk ? money(-risk) : "–", "text-short"],
              ["If target is hit", reward ? money(reward.reward, { sign: true }) : "–", "text-long"],
              ["Reward : risk", reward ? `${reward.rr} : 1` : "–", "text-ink"],
            ].map(([label, value, cls]) => (
              <div key={label} className="rounded-2xl bg-panel2 px-2 py-3">
                <p className="text-[11px] font-semibold text-muted">{label}</p>
                <p className={`text-base font-extrabold ${cls}`}>{value}</p>
              </div>
            ))}
          </div>

          {lots && (
            <p className={`text-xs font-semibold ${lots.lots < 0.01 ? "text-short" : "text-muted"}`}>
              {lots.lots < 0.01
                ? `Stop is too wide for this risk: even 0.01 lot would lose about ${money(lots.minLotRisk)}.`
                : `Lot size about ${lots.lots} (standard contract, check your broker).`}
            </p>
          )}

          {trade && (
            <div className="space-y-3 rounded-2xl border border-line p-4">
              <div className="flex gap-2">
                <Chip active={form.status === "open"} onClick={() => setForm((f) => ({ ...f, status: "open" }))}>
                  Still open
                </Chip>
                <Chip active={form.status === "closed"} onClick={() => setForm((f) => ({ ...f, status: "closed" }))}>
                  Closed
                </Chip>
              </div>
              {form.status === "closed" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2 flex flex-wrap gap-2">
                    <Chip onClick={() => setForm((f) => ({ ...f, pnl_usd: String(-risk) }))}>Stop hit ({money(-risk)})</Chip>
                    <Chip onClick={() => setForm((f) => ({ ...f, pnl_usd: "0" }))}>Breakeven</Chip>
                  </div>
                  <Field label="Exit price (optional)">
                    <input type="number" step="any" className={inputCls} value={form.exit_price} onChange={set("exit_price")} />
                  </Field>
                  <Field label="Profit / loss ($)" hint="Minus for a loss. Edit to match your broker.">
                    <input type="number" step="any" className={inputCls} value={form.pnl_usd} onChange={set("pnl_usd")} />
                  </Field>
                </div>
              )}
            </div>
          )}

          <Field label="Notes">
            <textarea rows={2} className={inputCls} value={form.notes} onChange={set("notes")} />
          </Field>

          {errors.length > 0 ? (
            <ul className="space-y-1 rounded-2xl bg-short/10 px-4 py-3 text-sm font-semibold text-short">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-sm font-semibold text-long">
              <CheckCircle2 size={16} /> {lots && lots.lots < 0.01 ? "Within your limit on paper, but see the lot size warning" : "Within your risk rules"}
            </p>
          )}
        </>
      ))}
    </Modal>
  );
}
