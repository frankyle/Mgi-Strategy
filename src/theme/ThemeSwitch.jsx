// ThemeSwitch.jsx — the little black "Fluenta | Ember" pill.
import React from "react";
import { THEMES, useTheme } from "./ThemeContext";

export default function ThemeSwitch({ className = "", iconOnly = false }) {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={`inline-flex items-center rounded-full bg-pill p-1 ${className}`}
    >
      {THEMES.map((t) => {
        const active = theme === t.id;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${t.label} theme`}
            title={`${t.label} theme`}
            onClick={() => setTheme(t.id)}
            className={`flex items-center gap-2 rounded-full text-xs font-semibold transition-colors ${
              iconOnly ? "h-7 w-7 justify-center" : "h-8 px-3"
            } ${active ? "bg-panel text-ink" : "text-pillink/70 hover:text-pillink"}`}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: t.dot }} />
            {!iconOnly && t.label}
          </button>
        );
      })}
    </div>
  );
}
