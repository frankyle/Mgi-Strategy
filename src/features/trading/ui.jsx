// Small shared building blocks for the trading screens.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

export const inputCls =
  "mt-1.5 w-full rounded-2xl border border-line bg-panel2 px-4 py-3 text-sm font-semibold text-ink outline-none transition focus:border-accent focus:bg-panel disabled:opacity-60";

export function Field({ label, hint, children, className = "" }) {
  return (
    <label className={`block text-xs font-semibold text-muted ${className}`}>
      {label}
      {children}
      {hint && <span className="mt-1 block font-medium">{hint}</span>}
    </label>
  );
}

export function Chip({ active, children, ...props }) {
  return (
    <button
      type="button"
      className={`rounded-full px-4 py-2 text-sm font-bold transition disabled:opacity-40 ${
        active ? "bg-pill text-pillink" : "bg-panel2 text-ink hover:bg-tint"
      }`}
      aria-pressed={active}
      {...props}
    >
      {children}
    </button>
  );
}

export function Modal({ title, subtitle, onClose, children, footer }) {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4 animate-fadeIn">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex max-h-[94vh] w-full max-w-xl flex-col overflow-hidden rounded-t-card bg-panel shadow-card sm:rounded-card animate-scaleIn"
      >
        <div className="flex items-start justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold text-ink">{title}</h2>
            {subtitle && <p className="text-xs font-medium text-muted">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-panel2 text-ink"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-5 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-line px-5 py-4">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
