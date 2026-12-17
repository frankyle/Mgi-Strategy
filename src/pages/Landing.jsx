import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Target,
  ShieldCheck,
  NotebookPen,
  Layers,
  TrendingUp,
  Zap,
  ChevronDown,
} from "lucide-react";
import Ticker from "../components/marketing/Ticker";
import PreviewSignalCard from "../components/marketing/PreviewSignalCard";
import PlanCard from "../components/marketing/PlanCard";
import { CandleStrip, LiveChart } from "../components/marketing/CandleChart";
import { previewSignals } from "../data/marketingSignals";
import { plans } from "../data/plans";

const steps = [
  { icon: Layers, title: "Pick a plan", body: "Start free for daily forex setups, or go Pro for forex, stocks, and commodities together." },
  { icon: Target, title: "Get the call", body: "Every setup ships with an entry, stop-loss, and take-profit level. No guessing what to do with it." },
  { icon: TrendingUp, title: "Manage the trade", body: "Follow the note on why the setup triggered, and your dashboard updates the moment it closes." },
];

const features = [
  { icon: Target, title: "Three levels on every call", body: "Entry, stop-loss and take-profit, written out before the trade, never after." },
  { icon: ShieldCheck, title: "Risk you can see", body: "Each setup shows where it's wrong, so you size the trade before you click." },
  { icon: NotebookPen, title: "Journaled and graded", body: "Every call is tracked through to an outcome so the results speak for themselves." },
  { icon: Zap, title: "Plain-language notes", body: "A short note on why it triggered: structure, session timing, and where risk sits." },
];

const faqs = [
  { q: "What markets do the setups cover?", a: "Forex on the free plan. Pro adds stocks and commodities such as gold and indices." },
  { q: "How do I pay for Pro or Mentorship?", a: "Create your account and log in. Our customer support contact is shown inside the app, and they'll guide you through payment and upgrade your account." },
  { q: "Can I try it before paying?", a: "Yes. The Starter plan is free and gives you one forex setup per day with full levels." },
  { q: "Are the signals financial advice?", a: "No. They are educational trade ideas. Trading carries risk, so never risk money you can't afford to lose." },
];

function Reveal({ children, delay = 0, className = "" }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}

function Faq({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-3xl bg-panel shadow-card">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold"
      >
        {q}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-panel2">
          <ChevronDown size={18} className={`text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && <p className="px-6 pb-6 text-sm leading-relaxed text-muted">{a}</p>}
    </div>
  );
}

const STEP_TINTS = ["bg-tinta", "bg-tintb", "bg-tintc"];

export default function Landing() {
  return (
    <>
      {/* ================= HERO ================= */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_85%_0%,rgb(var(--c-accent)/0.16),transparent_55%)]" />
        <CandleStrip className="absolute inset-x-0 bottom-0 opacity-30" height={220} />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-24 pt-12 md:pt-20 lg:grid-cols-2 lg:gap-14 lg:pb-32">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full bg-panel px-4 py-2 text-xs font-semibold shadow-card"
            >
              <span className="h-2 w-2 rounded-full bg-accent" /> Forex, stocks and commodities
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08, duration: 0.6 }}
              className="mt-6 text-5xl font-semibold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl"
            >
              Trade calls with a level, not a guess.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.16, duration: 0.6 }}
              className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg"
            >
              MGI Strategy posts entry, stop-loss, and take-profit levels for forex and stock setups,
              tracked, graded, and journaled in one dashboard, so you know exactly where you're in
              and exactly where you're out.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24, duration: 0.6 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-4 font-semibold text-onaccent transition-transform hover:scale-[1.03]"
              >
                Start free, get today's setup <ArrowRight size={18} />
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center gap-2 rounded-full bg-panel px-7 py-4 font-semibold text-ink shadow-card transition-transform hover:scale-[1.03]"
              >
                See plans
              </Link>
            </motion.div>

            <div className="mt-10 grid max-w-md grid-cols-3 gap-3">
              {[["3", "levels per call"], ["3", "markets covered"], ["1", "dashboard"]].map(([n, l]) => (
                <div key={l} className="rounded-3xl bg-panel/80 px-4 py-3 shadow-card backdrop-blur">
                  <p className="text-3xl font-semibold tracking-tight">{n}</p>
                  <p className="text-xs text-muted">{l}</p>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2, duration: 0.7 }}
            className="float-y"
          >
            <LiveChart />
          </motion.div>
        </div>
      </section>

      <Ticker />

      {/* ================= HOW IT WORKS ================= */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:py-28">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">From signal to closed trade in three steps</h2>
        </Reveal>
        <div className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.08}>
              <div className={`flex h-full min-h-[260px] flex-col justify-between rounded-card p-7 ${STEP_TINTS[i % STEP_TINTS.length]}`}>
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pill text-pillink">
                    <s.icon size={22} />
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-panel/70 text-sm font-bold">
                    {i + 1}
                  </span>
                </div>
                <div className="mt-10">
                  <h3 className="mb-1.5 text-2xl font-semibold tracking-tight">{s.title}</h3>
                  <p className="text-sm leading-relaxed text-ink/70">{s.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= EXAMPLE SIGNALS ================= */}
      <section className="px-3">
        <div className="mx-auto grid max-w-6xl items-center gap-12 rounded-[40px] bg-panel/60 p-6 shadow-card backdrop-blur sm:p-10 lg:grid-cols-2 lg:p-14">
          <Reveal>
            <h2 className="mb-4 text-3xl font-semibold tracking-tight md:text-5xl">A call you can act on in seconds</h2>
            <p className="max-w-md leading-relaxed text-muted">
              Direction, entry, where it's wrong, where it pays, and a one-line reason. Every call
              is written the same way so you never have to decode it.
            </p>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {previewSignals.slice(0, 2).map((s, i) => (
              <Reveal key={s.id} delay={i * 0.1}>
                <PreviewSignalCard signal={s} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FEATURES ================= */}
      <section className="mx-auto max-w-6xl px-4 py-20 md:py-28">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">Built on a trading desk's habits, not a marketing team's</h2>
          <p className="mt-4 leading-relaxed text-muted">
            Every call comes from the same read of price action we'd use on our own accounts,
            written in plain language and tracked through to a graded outcome.
          </p>
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.06}>
              <div className="h-full rounded-card bg-panel p-6 shadow-card">
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-tint text-accent">
                  <f.icon size={22} />
                </span>
                <h3 className="mb-1.5 text-lg font-bold">{f.title}</h3>
                <p className="text-sm leading-relaxed text-muted">{f.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= PLANS ================= */}
      <section className="mx-auto max-w-6xl px-4 pb-20 md:pb-28">
        <Reveal className="mx-auto mb-14 max-w-2xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">Start free. Upgrade when you're ready.</h2>
        </Reveal>
        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((p, i) => (
            <Reveal key={p.name} delay={i * 0.08}>
              <PlanCard plan={p} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="mx-auto max-w-3xl px-4 pb-20 md:pb-28">
        <Reveal className="mb-10 text-center">
          <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Questions, answered</h2>
        </Reveal>
        <div className="space-y-3">
          {faqs.map((f) => (
            <Faq key={f.q} {...f} />
          ))}
        </div>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="px-3 pb-6">
        <Reveal className="relative mx-auto max-w-6xl overflow-hidden rounded-[40px] bg-pill text-pillink">
          <CandleStrip className="absolute inset-x-0 bottom-0 opacity-40" seed={29} height={200} />
          <div className="relative px-6 py-20 text-center md:py-28">
            <h2 className="text-4xl font-semibold tracking-tight md:text-6xl">Your next setup is already loading.</h2>
            <p className="mt-4 text-lg text-pillink/70">Create a free account and get today's setup.</p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                to="/signup"
                className="rounded-full bg-accent px-8 py-4 font-semibold text-onaccent transition-transform hover:scale-[1.03]"
              >
                Create your free account
              </Link>
              <Link
                to="/pricing"
                className="inline-flex items-center justify-center rounded-full bg-pillink/10 px-8 py-4 font-semibold text-pillink transition-colors hover:bg-pillink/20"
              >
                See plans
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </>
  );
}
