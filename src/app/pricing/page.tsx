import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero, SectionHead } from "@/components/site/Sections";
import { PricingPlans } from "@/components/home/PricingPlans";
import { PASSES, PASS_ORDER, PAYMENT_TYPE, PLANS } from "@/lib/plans";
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

      {/* The three ways to pay, so nobody mistakes a pass for a subscription */}
      <section className="pg-sec pr-kinds-sec" aria-label="Ways to pay">
        <div className="hm-in">
          <ul className="pr-kinds">
            <li><a href="#pr-plans"><b>Monthly plans</b><span>{PAYMENT_TYPE.plan}</span><em>From ${PLANS.starter.price} a month</em></a></li>
            <li><a href="#pr-pass"><b>Single-event passes</b><span>{PAYMENT_TYPE.pass}</span><em>From ${PASSES[PASS_ORDER[0]].price}, once</em></a></li>
            <li><a href="#pr-fees"><b>Tickets and paid orders</b><span>{PAYMENT_TYPE.fee}</span><em>From {pct(PLATFORM_FEE_RATE.events)} of each paid order</em></a></li>
          </ul>
        </div>
      </section>

      <section className="pg-sec hpr" aria-labelledby="pr-plans">
        <div className="hm-in">
          <SectionHead id="pr-plans" title="Monthly plans" sub={`${PAYMENT_TYPE.plan}, billed monthly or yearly. For businesses running events every month.`} center />
          <div className="rv"><PricingPlans /></div>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="pr-pass">
        <div className="hm-in">
          <div className="hpr-passes rv">
            <div><span className="pr-kind">{PAYMENT_TYPE.pass}</span><h2 id="pr-pass" className="hm-h2" style={{ fontSize: "clamp(28px, 3vw, 40px)" }}>Just one event? Get a single-event pass</h2><p>Pay once for one form: orders, tickets or RSVPs. It isn&apos;t a subscription and never renews. It includes the sealed envelope and every design, and lasts until 30 days after your event.</p></div>
            <ul>
              {PASS_ORDER.map((t) => (
                <li key={t}><b>${PASSES[t].price}</b><span>{PASSES[t].name}<em>{PASSES[t].guests}</em></span><small>One time · {PASSES[t].texts.toLocaleString("en-US")} texts included</small></li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="pg-sec" aria-labelledby="pr-fees">
        <div className="hm-in pg-two">
          <div className="rv">
            <span className="pr-kind">{PAYMENT_TYPE.fee}</span>
            <h2 id="pr-fees" className="hm-h2" style={{ fontSize: "clamp(28px, 3vw, 40px)" }}>Selling tickets and taking payments</h2>
            <p className="hm-sub">Sell tickets and take pre-paid orders through your own Stripe or Square account. Buyers pay you directly, and payouts go straight to your bank.</p>
          </div>
          <ul className="pg-pains good rv">
            <li><span><b>A small booking fee per paid order</b><span>{pct(PLATFORM_FEE_RATE.none)} with an event pass, {pct(PLATFORM_FEE_RATE.starter)} on {PLANS.starter.name}, {pct(PLATFORM_FEE_RATE.pro)} on {PLANS.pro.name} and {pct(PLATFORM_FEE_RATE.events)} on {PLANS.events.name}. Charged only when a guest pays. You choose whether guests pay it or you do.</span></span></li>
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
