import { Link } from "react-router-dom";
import { Check } from "lucide-react";

export default function PlanCard({ plan }) {
  const paid = plan.price !== "Free";
  const hi = plan.highlight;
  return (
    <div
      className={`relative flex h-full flex-col rounded-card p-7 shadow-card ${
        hi ? "bg-accent text-onaccent" : "bg-panel text-ink"
      }`}
    >
      {hi && (
        <span className="absolute right-6 top-6 rounded-full bg-onaccent/20 px-3 py-1 text-xs font-bold">
          Most popular
        </span>
      )}
      <h3 className="text-lg font-bold">{plan.name}</h3>
      <p className={`mt-1 text-sm ${hi ? "text-onaccent/[0.85]" : "text-muted"}`}>{plan.tagline}</p>
      <p className="mb-7 mt-6 text-5xl font-semibold tracking-tight">
        {plan.price}
        <span className={`ml-1 text-sm font-medium ${hi ? "text-onaccent/80" : "text-muted"}`}>{plan.period}</span>
      </p>
      <ul className={`mb-8 flex flex-1 flex-col gap-3 text-sm ${hi ? "text-onaccent/95" : "text-muted"}`}>
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                hi ? "bg-onaccent/25 text-onaccent" : "bg-tint text-accent"
              }`}
            >
              <Check size={12} strokeWidth={3} />
            </span>
            {f}
          </li>
        ))}
      </ul>
      <Link
        to="/signup"
        className={`rounded-full px-5 py-3.5 text-center text-sm font-semibold transition-transform hover:scale-[1.02] ${
          hi ? "bg-onaccent text-ink" : "bg-pill text-pillink"
        }`}
      >
        {plan.cta}
      </Link>
      {paid && (
        <p className={`mt-3 text-center text-xs ${hi ? "text-onaccent/80" : "text-muted"}`}>
          Create your account, then reach customer support inside the app.
        </p>
      )}
    </div>
  );
}
