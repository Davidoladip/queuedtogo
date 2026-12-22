"use client";

import Link from "next/link";
import { useState } from "react";
import { PLANS, PLAN_ORDER } from "@/lib/plans";

/** Plans with a monthly / yearly switch. Prices come straight from the plan list; yearly is 2 months free. */
export function PricingPlans() {
  const [yearly, setYearly] = useState(false);
  return (
    <div className="pp">
      <div className="pp-toggle" role="radiogroup" aria-label="Billing period" style={{ ["--i" as string]: yearly ? 1 : 0 }}>
        <button type="button" role="radio" aria-checked={!yearly} onClick={() => setYearly(false)}>Monthly</button>
        <button type="button" role="radio" aria-checked={yearly} onClick={() => setYearly(true)}>Yearly <em>2 months free</em></button>
      </div>
      <div className="pp-grid">
        {PLAN_ORDER.map((k) => {
          const p = PLANS[k];
          const pick = k === "pro";
          return (
            <article key={k} className={`pp-plan${pick ? " pick" : ""}`} aria-labelledby={`pp-${k}`}>
              {pick && <span className="pp-flag">Most popular</span>}
              <h3 id={`pp-${k}`}>{p.name}</h3>
              <p className="pp-blurb">{p.blurb}</p>
              <p className="pp-price" aria-live="polite">
                <b>${yearly ? p.annual.toLocaleString("en-US") : p.price}</b><span>{yearly ? "a year" : "a month"}</span>
              </p>
              <p className="pp-kind">{yearly ? "Yearly subscription" : "Monthly subscription"} · renews until you cancel</p>
              <p className="pp-alt">{yearly ? `That's $${(p.annual / 12).toFixed(2)} a month` : `or $${p.annual.toLocaleString("en-US")} a year`}</p>
              <Link href="/signup" className={`hb ${pick ? "hb-primary" : "hb-secondary"} hb-block`}>Choose {p.name}</Link>
              <ul className="pp-feats">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
