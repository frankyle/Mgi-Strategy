// AuthShell.jsx — shared frame for Sign in / Sign up so they match the site.
import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import ThemeSwitch from "../../theme/ThemeSwitch";
import { CandleStrip } from "../marketing/CandleChart";

export function AuthField({ icon: Icon, ...inputProps }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={18} />
      <input
        {...inputProps}
        className="w-full rounded-full bg-panel2 py-3.5 pl-11 pr-5 text-sm text-ink outline-none placeholder:text-muted focus:ring-2 focus:ring-accent/40"
      />
    </div>
  );
}

export default function AuthShell({ title, subtitle, error, children, footer }) {
  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_80%_0%,rgb(var(--c-accent)/0.16),transparent_55%)]" />
      <CandleStrip className="absolute inset-x-0 bottom-0 opacity-30" height={200} />

      <header className="relative flex items-center justify-between p-4 sm:p-6">
        <Link to="/" className="flex items-center gap-2.5" aria-label="MGI Strategy home">
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-pill text-base font-extrabold text-pillink">M</span>
          <span className="text-base font-bold tracking-tight">MGI Strategy</span>
        </Link>
        <ThemeSwitch />
      </header>

      <div className="relative flex flex-1 items-center justify-center p-4 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-md rounded-[36px] bg-panel p-8 shadow-card sm:p-10"
        >
          <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
          <p className="mb-7 mt-1.5 text-sm text-muted">{subtitle}</p>

          {error && (
            <p role="alert" className="mb-5 rounded-2xl bg-short/10 px-4 py-3 text-sm font-medium text-short">
              {error}
            </p>
          )}

          {children}

          <p className="mt-6 text-center text-sm text-muted">{footer}</p>
        </motion.div>
      </div>
    </div>
  );
}
