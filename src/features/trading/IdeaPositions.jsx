// The trades taken from one idea, shown inside the idea editor.
import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import useBook from "./useBook";
import TradeTicket from "./TradeTicket";
import { isOpen, money, netOf } from "./riskRules";

export default function IdeaPositions({ idea }) {
  const { accounts, trades, error, reload, loading } = useBook();
  const [ticket, setTicket] = useState(null); // { trade? }
  const mine = trades
    .filter((t) => String(t.idea_id) === String(idea.id))
    .sort((a, b) => a.type.localeCompare(b.type) || a.entry_no - b.entry_no);

  return (
    <div className="space-y-3 rounded-card border border-line bg-panel p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-base font-extrabold text-ink">Trades from this idea</p>
          <p className="text-xs font-medium text-muted">Saved idea: {idea.pair} · {idea.signal}</p>
        </div>
        <button
          type="button"
          onClick={() => setTicket({})}
          disabled={loading || !!error}
          className="flex items-center gap-1 rounded-full bg-pill px-4 py-2.5 text-sm font-bold text-pillink disabled:opacity-40"
        >
          <Plus size={16} /> Take trade
        </button>
      </div>

      {error && <p className="text-sm font-semibold text-short">{error}</p>}

      {mine.map((t) => (
        <button
          type="button"
          key={t.id + t.type}
          onClick={() => setTicket({ trade: t })}
          className="flex w-full items-center justify-between gap-3 rounded-2xl bg-panel2 px-4 py-3 text-left"
        >
          <span className="min-w-0">
            <span className="block truncate text-sm font-bold text-ink">
              {accounts.find((a) => a.id === t.account_id)?.name || `${t.type} account`} · entry {t.entry_no}
            </span>
            <span className="text-xs font-medium text-muted">
              {t.entry_price != null && `At ${t.entry_price} · `}
              {t.stop_loss != null && `stop ${t.stop_loss} · `}risk {money(t.risk_usd)}
            </span>
          </span>
          <span className="flex items-center gap-2">
            <span className={`text-sm font-extrabold ${netOf(t) > 0 ? "text-long" : netOf(t) < 0 ? "text-short" : "text-muted"}`}>
              {isOpen(t) ? "Open" : money(netOf(t), { sign: true })}
            </span>
            <Pencil size={15} className="text-muted" />
          </span>
        </button>
      ))}

      {ticket && (
        <TradeTicket
          idea={idea}
          trade={ticket.trade}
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
