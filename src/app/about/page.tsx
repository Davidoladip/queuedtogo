import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero, SectionHead } from "@/components/site/Sections";
import { storyReady } from "@/lib/marketing/story";
import { NavIcon } from "@/components/site/NavIcon";
import { LEGAL } from "@/lib/legal";
import { PRODUCTS, SOLUTIONS } from "@/lib/site-nav";

export const metadata: Metadata = {
  title: "About QueuedToGo",
  description: "QueuedToGo is an event operations platform for collecting orders, selling tickets and sending invitations, then running everything that happens next.",
  alternates: { canonical: "/about" },
};

const PRINCIPLES = [
  { t: "What happens after the form", d: "Collecting information is the easy part. QueuedToGo is built for what comes next: making the order, checking people in and keeping everyone informed." },
  { t: "Your brand, not ours", d: "Customers see your colours, fonts and artwork from the first tap to the confirmation page." },
  { t: "Your money, your account", d: "Payments go through your own Stripe or Square account and straight to your bank." },
  { t: "Respect for your customers", d: "Texts go only to people who agree to them, and anyone can reply STOP at any time." },
];

/** About: what QueuedToGo is, who makes it and who it's for. Facts only; the founding story has its own page. */
export default function AboutPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="About" icon="info" title="One platform for the whole event experience." lede="QueuedToGo helps businesses collect orders, manage production, coordinate guests and automate event experiences, in one workspace." />

      <section className="pg-sec" aria-labelledby="ab-what">
        <div className="hm-in pg-two">
          <div className="rv">
            <SectionHead id="ab-what" title="What we make" />
            <p className="hm-sub">Three connected products that share one workspace, so an order, a ticket and a guest list never need copying between tools.</p>
          </div>
          <ul className="pg-pains good rv">
            {PRODUCTS.map((p) => <li key={p.href}><span><b><Link href={p.href} className="pg-flat">{p.label}</Link></b><span>{p.desc}</span></span></li>)}
          </ul>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="ab-how">
        <div className="hm-in">
          <SectionHead id="ab-how" title="What we believe" />
          <ul className="pg-feats">{PRINCIPLES.map((p) => <li key={p.t} className="pg-feat rv"><h3>{p.t}</h3><p>{p.d}</p></li>)}</ul>
        </div>
      </section>

      <section className="pg-sec" aria-labelledby="ab-who">
        <div className="hm-in">
          <SectionHead id="ab-who" title="Who it's for" />
          <ul className="pg-cards">
            {SOLUTIONS.map((s) => <li key={s.href} className="rv"><Link href={s.href} className="pg-card"><span className="pg-card-tx">{s.icon && <span className="sn-ic"><NavIcon kind={s.icon} /></span>}<b>{s.label}</b><span>{s.desc}</span></span></Link></li>)}
          </ul>
          <p className="pg-also rv">QueuedToGo is made by {LEGAL.operator} in {LEGAL.address}. {storyReady() && <><Link href="/about/story">Read our story</Link>. </>}Questions? <Link href="/contact">Get in touch</Link>.</p>
        </div>
      </section>

      <CtaBand />
    </MarketingShell>
  );
}
