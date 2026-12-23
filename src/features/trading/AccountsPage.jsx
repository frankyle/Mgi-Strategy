// AccountsPage — Funded and Personal tabs: balance, risk, profit and every trade.
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Lightbulb, Pencil, Plus, Settings2, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import useBook from "./useBook";
import TradeTicket from "./TradeTicket";
import AccountForm from "./AccountForm";
import { Modal } from "./ui";
import { accountStats, entryRisk, ideaCap, isOpen, money, netOf, round2 } from "./riskRules";
import { deleteAccount, deleteTrade } from "./tradingService";

const LEGACY = "legacy";
const tone = (n) => (n > 0 ? "text-long" : n < 0 ? "text-short" : "text-ink");

function Stat({ label, value, sub, className = "text-ink" }) {
  return (
    <div className="rounded-card bg-panel p-4 shadow-card sm:p-5">
      <p className="text-xs font-semibold text-muted">{label}</p>
      <p className={`mt-1 text-xl font-extrabold sm:text-2xl ${className}`}>{value}</p>
      <p className="mt-0.5 text-xs font-medium text-muted">{sub}</p>
    </div>
  );
}

function EquityCurve({ size, trades }) {
  const data = useMemo(() => {
    let balance = size;
    const closed = trades.filter((t) => !isOpen(t)).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    return [
      { label: "Start", balance },
      ...closed.map((t) => {
        balance = round2(balance + netOf(t));
        return { label: `${t.date} ${t.pair}`, balance };
      }),
    ];
  }, [size, trades]);

  return (
    <div className="rounded-card bg-panel p-5 shadow-card">
      <p className="text-sm font-extrabold text-ink">Balance over time</p>
      {data.length < 2 ? (
        <p className="py-10 text-center text-sm font-medium text-muted">Close a trade and your balance line appears here.</p>
      ) : (
        <div className="mt-3 h-56">
          <ResponsiveContainer>
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="bal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="rgb(var(--c-accent))" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="rgb(var(--c-accent))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="label" hide />
              <YAxis
                width={64}
                domain={["auto", "auto"]}
                tickFormatter={(v) => money(v)}
                tick={{ fontSize: 11, fill: "rgb(var(--c-muted))" }}
                axisLine={false}
                tickLine={false}
              />
              <ReferenceLine y={size} stroke="rgb(var(--c-muted))" strokeDasharray="4 4" />
              <Tooltip
                formatter={(v) => [money(v), "Balance"]}
                contentStyle={{ borderRadius: 16, border: "none", background: "rgb(var(--c-pill))", color: "rgb(var(--c-pillink))" }}
                itemStyle={{ color: "rgb(var(--c-pillink))" }}
              />
              <Area type="monotone" dataKey="balance" stroke="rgb(var(--c-accent))" strokeWidth={3} fill="url(#bal)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

function TradeRow({ trade, size, hasEntry2, onEdit, onDelete }) {
  const net = netOf(trade);
  const open = isOpen(trade);
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-4 sm:px-5">
      <span
        className={`w-14 rounded-full py-1 text-center text-xs font-extrabold uppercase ${
          trade.signal === "Sell" ? "bg-short/10 text-short" : "bg-long/10 text-long"
        }`}
      >
        {trade.signal}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-extrabold text-ink">
          {trade.pair}
          {trade.status && <span className="ml-2 text-xs font-semibold text-muted">entry {trade.entry_no}</span>}
          {trade.idea_id && (
            <Link to="/dashboard/tradersidea" title="From a trading idea" className="ml-2 inline-block align-middle text-accent">
              <Lightbulb size={14} />
            </Link>
          )}
        </p>
        <p className="text-xs font-medium text-muted">
          {trade.date}
          {trade.entry_price != null && ` · in ${trade.entry_price}`}
          {trade.stop_loss != null && ` · stop ${trade.stop_loss}`}
          {trade.take_profit != null && ` · target ${trade.take_profit}`}
        </p>
        {trade.notes && <p className="truncate text-xs text-muted">{trade.notes}</p>}
      </div>
      <div className="text-right">
        <p className="text-xs font-semibold text-muted">
          Risk {money(trade.risk_usd)}
          {size ? ` (${round2((trade.risk_usd / size) * 100)}%)` : ""}
        </p>
        <p className={`text-base font-extrabold ${open ? "text-accent" : tone(net)}`}>
          {open ? "Open" : money(net, { sign: true })}
        </p>
      </div>
      <div className="flex gap-1">
        <button onClick={onEdit} aria-label={`Edit or close ${trade.pair}`} className="flex h-9 items-center gap-1 rounded-full bg-panel2 px-3 text-xs font-bold text-ink hover:bg-tint">
          <Pencil size={14} /> {open ? "Edit / close" : "Edit"}
        </button>
        <button
          onClick={onDelete}
          disabled={hasEntry2}
          title={hasEntry2 ? "Delete entry 2 first" : "Delete"}
          aria-label={`Delete ${trade.pair}`}
          className="flex h-9 w-9 items-center justify-center rounded-full text-short hover:bg-short/10 disabled:opacity-30"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </li>
  );
}

export default function AccountsPage({ type }) {
  const { accounts, trades, loading, error, setupNeeded, reload } = useBook();
  const [selected, setSelected] = useState({});
  const [accountModal, setAccountModal] = useState(null); // {account?}
  const [ticket, setTicket] = useState(null); // {trade?}
  const [filter, setFilter] = useState("all");

  const list = accounts.filter((a) => a.type === type);
  const legacy = trades.filter((t) => t.type === type && !t.account_id);
  const currentId =
    selected[type] === LEGACY && legacy.length ? LEGACY : list.find((a) => a.id === selected[type])?.id || list[0]?.id || (legacy.length ? LEGACY : null);
  const account = list.find((a) => a.id === currentId) || null;
  const mine = currentId === LEGACY ? legacy : trades.filter((t) => t.type === type && account && t.account_id === account.id);
  const stats = accountStats(account, mine);
  const shown = mine.filter((t) => filter === "all" || (filter === "open") === isOpen(t));

  const removeTrade = async (t) => {
    if (!window.confirm(`Delete this ${t.pair} trade?`)) return;
    const res = await deleteTrade(t.type, t.id);
    if (!res.success) return toast.error(res.error.message);
    toast.success("Trade deleted");
    reload();
  };

  const removeAccount = async () => {
    if (mine.length) return toast.error("Delete this account's trades first.");
    if (!window.confirm(`Delete ${account.name}?`)) return;
    const res = await deleteAccount(account.id);
    if (!res.success) return toast.error(res.error.message);
    setAccountModal(null);
    reload();
  };

  return (
    <div className="mx-auto max-w-6xl space-y-4 sm:space-y-5 lg:pb-16 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-full bg-panel p-1 shadow-card">
          {["funded", "personal"].map((t) => (
            <Link
              key={t}
              to={`/dashboard/${t}`}
              className={`rounded-full px-5 py-2.5 text-sm font-bold capitalize ${t === type ? "bg-pill text-pillink" : "text-muted"}`}
            >
              {t}
            </Link>
          ))}
        </div>
        <button
          onClick={() => setAccountModal({})}
          disabled={setupNeeded}
          className="flex items-center gap-1.5 rounded-full bg-panel px-4 py-3 text-sm font-bold text-ink shadow-card disabled:opacity-40"
        >
          <Plus size={16} /> New account
        </button>
      </div>

      {error && <p className="rounded-card bg-short/10 p-4 text-sm font-semibold text-short">{error}</p>}
      {loading && <p className="py-10 text-center text-sm font-semibold text-muted">Loading your accounts…</p>}

      {!loading && currentId === null && !error && (
        <div className="rounded-card bg-panel p-6 shadow-card">
          <h2 className="mb-4 text-lg font-extrabold text-ink">Create your first {type} account</h2>
          <AccountForm key={type} type={type} onSaved={reload} />
        </div>
      )}

      {currentId && (
        <>
          {/* account switcher */}
          <div className="flex gap-3 overflow-x-auto pb-1">
            {[...list, ...(legacy.length ? [{ id: LEGACY, name: "Older trades" }] : [])].map((a) => {
              const s = accountStats(a, a.id === LEGACY ? legacy : trades.filter((t) => t.account_id === a.id));
              const active = a.id === currentId;
              return (
                <button
                  key={a.id}
                  onClick={() => setSelected((v) => ({ ...v, [type]: a.id }))}
                  className={`min-w-[190px] shrink-0 rounded-card p-4 text-left shadow-card transition ${
                    active ? "bg-pill text-pillink" : "bg-panel text-ink"
                  }`}
                >
                  <p className="truncate text-xs font-semibold opacity-70">{a.name}</p>
                  <p className="mt-1 text-2xl font-extrabold">{money(a.id === LEGACY ? s.net : s.balance)}</p>
                  <p className="text-xs font-semibold opacity-70">
                    {a.id === LEGACY ? "net, not linked to an account" : `${money(s.net, { sign: true })} (${s.netPct}%)`}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Profit / loss"
              value={money(stats.net, { sign: true })}
              sub={account ? `${stats.netPct}% of ${money(stats.size)}` : "closed trades"}
              className={tone(stats.net)}
            />
            <Stat
              label="At risk right now"
              value={money(stats.openRisk)}
              sub={account ? `${stats.openRiskPct}% · ${stats.openCount} open` : `${stats.openCount} open`}
              className={stats.openRisk ? "text-accent" : "text-ink"}
            />
            <Stat
              label="Win rate"
              value={stats.winRate === null ? "–" : `${stats.winRate}%`}
              sub={`${stats.wins} won · ${stats.losses} lost`}
            />
            <Stat
              label="Max per idea"
              value={account ? money(ideaCap(type, account.size)) : "–"}
              sub={account ? `${money(entryRisk(type, account.size))} per entry` : "no account"}
            />
          </div>

          {account && <EquityCurve size={stats.size} trades={mine} />}

          <div className="overflow-hidden rounded-card bg-panel shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
              <div className="flex gap-1">
                {["all", "open", "closed"].map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize ${filter === f ? "bg-pill text-pillink" : "text-muted"}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              {account && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setAccountModal({ account })}
                    className="flex items-center gap-1.5 rounded-full bg-panel2 px-3.5 py-2 text-xs font-bold text-ink"
                  >
                    <Settings2 size={14} /> Edit account
                  </button>
                  <button onClick={() => setTicket({})} className="flex items-center gap-1.5 rounded-full bg-pill px-3.5 py-2 text-xs font-bold text-pillink">
                    <Plus size={14} /> Add trade
                  </button>
                </div>
              )}
            </div>
            {shown.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm font-medium text-muted">
                No trades here yet. Open <Link className="font-bold text-accent" to="/dashboard/tradersidea">Traders Ideas</Link> and press Trade.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {shown.map((t) => (
                  <TradeRow
                    key={t.id}
                    trade={t}
                    size={account?.size}
                    hasEntry2={
                      t.entry_no === 1 && !!t.idea_id &&
                      mine.some((o) => o.id !== t.id && o.idea_id === t.idea_id && o.entry_no === 2)
                    }
                    onEdit={() => (list.length ? setTicket({ trade: t }) : toast("Create an account, then edit this trade to link it."))}
                    onDelete={() => removeTrade(t)}
                  />
                ))}
              </ul>
            )}
          </div>
        </>
      )}

      {/* older trades can be linked once an account exists */}
      {currentId === LEGACY && !list.length && (
        <div className="rounded-card bg-panel p-6 shadow-card">
          <h2 className="mb-4 text-lg font-extrabold text-ink">Create a {type} account</h2>
          <AccountForm key={type} type={type} onSaved={reload} />
        </div>
      )}

      {accountModal && (
        <Modal title={accountModal.account ? "Edit account" : `New ${type} account`} onClose={() => setAccountModal(null)}>
          <AccountForm
            type={type}
            account={accountModal.account}
            onSaved={async (a) => {
              await reload();
              setSelected((v) => ({ ...v, [type]: a.id }));
              setAccountModal(null);
            }}
          />
          {accountModal.account && (
            <button onClick={removeAccount} className="text-sm font-bold text-short">
              Delete this account
            </button>
          )}
        </Modal>
      )}

      {ticket && (
        <TradeTicket
          trade={ticket.trade}
          initialAccount={account || list[0]}
          accounts={accounts}
          trades={trades}
          onAccountsChanged={reload}
          onClose={() => setTicket(null)}
          onSaved={() => {
            setTicket(null);
            reload();
          }}
        />
      )}
    </div>
  );
}
