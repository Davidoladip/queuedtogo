import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero, SectionHead } from "@/components/site/Sections";
import { PricingPlans } from "@/components/home/PricingPlans";
import { PASSES, PASS_ORDER, PLANS } from "@/lib/plans";
import { PLATFORM_FEE_RATE } from "@/lib/payments";
import { FAQ } from "@/lib/faq";

const pct = (r: number) => `${+(r * 100).toFixed(1)}%`;

export const metadata: Metadata = {
  title: "Pricing: plans and one-time event passes",
  description: `Build and test for free. Go live with a plan from $${PLANS.starter.price} a month, or pay once with an event pass from $${PASSES["100"].price}. Change or cancel any time.`,
  alternates: { canonical: "/pricing" },
};

/** Pricing. Every number comes from the plan list, so this page can never disagree with billing. */
export default function PricingPage() {
  const faq = FAQ.filter((f) => /plan|trial|reply|texts|cancel|pass|ticket|team/i.test(f.q));
  return (
    <MarketingShell>
      <PageHero eyebrow="Pricing" icon="tickets" title="Simple pricing for every kind of event." lede="Build and test your forms for free. Go live with a plan, or pay once with an event pass. Change or cancel any time." note="No credit card required to build and test." />

      <section className="pg-sec hpr" aria-labelledby="pr-plans">
        <div className="hm-in">
          <SectionHead id="pr-plans" title="Plans" sub="For businesses running events every month." center />
          <div className="rv"><PricingPlans /></div>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="pr-pass">
        <div className="hm-in">
          <div className="hpr-passes rv">
            <div><h2 id="pr-pass" className="hm-h2" style={{ fontSize: "clamp(28px, 3vw, 40px)" }}>Just one event? Get an event pass</h2><p>Pay once for one form: orders, tickets or RSVPs. It doesn&apos;t renew, includes the sealed envelope and every design, and lasts until 30 days after your event.</p></div>
            <ul>
              {PASS_ORDER.map((t) => (
                <li key={t}><b>${PASSES[t].price}</b><span>{PASSES[t].name}</span><small>{PASSES[t].texts.toLocaleString("en-US")} texts included</small></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="pg-sec" aria-labelledby="pr-fees">
        <div className="hm-in pg-two">
          <div className="rv">
            <h2 id="pr-fees" className="hm-h2" style={{ fontSize: "clamp(28px, 3vw, 40px)" }}>Taking payments</h2>
            <p className="hm-sub">Sell tickets and take pre-paid orders through your own Stripe or Square account. Buyers pay you directly, and payouts go straight to your bank.</p>
          </div>
          <ul className="pg-pains good rv">
            <li><span><b>A small booking fee per paid order</b><span>{pct(PLATFORM_FEE_RATE.none)} with an event pass, {pct(PLATFORM_FEE_RATE.starter)} on Starter, down to {pct(PLATFORM_FEE_RATE.events)} on Events. You choose whether guests pay it or you do.</span></span></li>
            <li><span><b>Card fees from your provider</b><span>Stripe&apos;s or Square&apos;s own card fees also apply.</span></span></li>
            <li><span><b>Free forms stay free to use</b><span>Orders and RSVPs that don&apos;t take payment have no booking fee.</span></span></li>
          </ul>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="pr-faq">
        <div className="hm-in pg-two">
          <h2 id="pr-faq" className="hm-h2 rv">Questions about pricing</h2>
          <div className="pg-faq rv">{faq.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}<p className="pg-also"><Link href="/faq">See all questions →</Link></p></div>
        </div>
      </section>

      <CtaBand title="Build your first form today." secondary={{ href: "/templates", label: "Explore Templates" }} />
    </MarketingShell>
  );
}
