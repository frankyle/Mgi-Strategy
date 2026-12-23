import { useState } from "react";
import toast from "react-hot-toast";
import { FUNDED, PERSONAL, ideaCap, entryRisk, money, sizeError } from "./riskRules";
import { saveAccount } from "./tradingService";
import { Chip, Field, inputCls } from "./ui";

export default function AccountForm({ type, account, onSaved, onCancel }) {
  const rules = type === "funded" ? FUNDED : PERSONAL;
  const [name, setName] = useState(account?.name || "");
  const [size, setSize] = useState(account?.size ?? rules.defaultSize);
  const [busy, setBusy] = useState(false);
  const error = sizeError(type, size);

  const save = async () => {
    if (error) return toast.error(error);
    setBusy(true);
    const fallback = `${type === "funded" ? "Funded" : "Personal"} ${money(size)}`;
    const res = await saveAccount({ id: account?.id, type, name: name || fallback, size });
    setBusy(false);
    if (!res.success) return toast.error(res.error.message);
    toast.success(account ? "Account updated" : "Account created");
    onSaved(res.data);
  };

  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-semibold text-muted">Account size (your capital)</p>
        <div className="flex flex-wrap gap-2">
          {rules.presets.map((p) => (
            <Chip key={p} active={Number(size) === p} onClick={() => setSize(p)}>
              {money(p)}
            </Chip>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Or type any amount ($)">
          <input type="number" min="1" className={inputCls} value={size} onChange={(e) => setSize(e.target.value)} />
        </Field>
        <Field label="Account name (optional)">
          <input className={inputCls} value={name} placeholder="e.g. FTMO phase 1" onChange={(e) => setName(e.target.value)} />
        </Field>
      </div>

      {error ? (
        <p className="rounded-2xl bg-short/10 px-4 py-3 text-sm font-semibold text-short">{error}</p>
      ) : (
        <p className="rounded-2xl bg-tint px-4 py-3 text-sm font-semibold text-ink">
          Risk per entry {money(entryRisk(type, size))} · most per idea {money(ideaCap(type, size))}
        </p>
      )}

      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-full px-4 py-2.5 text-sm font-bold text-muted">
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={save}
          disabled={busy || !!error}
          className="rounded-full bg-pill px-5 py-2.5 text-sm font-bold text-pillink disabled:opacity-40"
        >
          {account ? "Save account" : "Create account"}
        </button>
      </div>
    </div>
  );
}
