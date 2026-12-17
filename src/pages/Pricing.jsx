import { Link } from "react-router-dom";
import { plans } from "../data/plans";
import PlanCard from "../components/marketing/PlanCard";
import { CandleStrip } from "../components/marketing/CandleChart";

export default function Pricing() {
  return (
    <div className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgb(var(--c-accent)/0.16),transparent_70%)]" />
      <section className="relative mx-auto max-w-6xl px-4 pb-28 pt-14 md:pt-20">
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Pick how deep you want to go</h1>
          <p className="mt-4 text-lg text-muted">
            Start free, upgrade when you're ready for stocks and commodities alongside forex.
            Cancel any time.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <PlanCard key={p.name} plan={p} />
          ))}
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-5 rounded-card bg-panel p-7 text-center shadow-card sm:flex-row sm:p-9 sm:text-left">
          <div>
            <p className="text-xl font-semibold">Not sure which plan fits?</p>
            <p className="mt-1 text-sm text-muted">
              Create a free account. Our customer support contact is available inside the app once you log in.
            </p>
          </div>
          <Link
            to="/signup"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-pill px-7 py-3.5 text-sm font-semibold text-pillink transition-transform hover:scale-[1.03]"
          >
            Create free account
          </Link>
        </div>
      </section>
      <CandleStrip className="absolute inset-x-0 bottom-0 opacity-25" seed={5} />
    </div>
  );
}
