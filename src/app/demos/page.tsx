import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero, SectionHead } from "@/components/site/Sections";
import { Arrow } from "@/components/site/NavIcon";
import { SHOWCASE } from "@/lib/samples/showcase";
import { SIGNUP } from "@/lib/site-nav";

export const metadata: Metadata = {
  title: "Live demos: try QueuedToGo before you sign up",
  description: "Interactive QueuedToGo demos: a live personalization order form, a sealed-envelope wedding invitation, a festival ticketing page and a customer order tracking page. Nothing you type is saved.",
  alternates: { canonical: "/demos" },
};

const MAIN = [
  { href: "/demo", title: "Holiday activation order", text: "Order a personalised keepsake and watch the name appear on it as you type.", shot: "/site/orders-form.webp", tag: "Live Orders" },
  { href: "/demo/sample/holiday?view=form", title: "Live name preview", text: "Type a name and watch it appear on the keepsake, as a personalization stand would.", shot: "/site/personalization-form.webp", tag: "Live Orders" },
  { href: "/demo/invitation", title: "Wedding invitation", text: "Open the sealed envelope and reply with a plus-one.", shot: "/home/invite_open.webp", tag: "Digital Invitations" },
  { href: "/demo/sample/festival", title: "Festival tickets and merch", text: "Pick ticket types and add merch to the same order.", shot: "/site/tickets-form.webp", tag: "Event Ticketing" },
  { href: "/demo/track", title: "Order tracking page", text: "What a customer sees when they follow their order.", shot: "/site/track.webp", tag: "Live Orders" },
  { href: "/demo/sample/corporate?view=form", title: "Corporate registration", text: "Register for a summit with session picks and an RSVP.", shot: "/site/corporate-form.webp", tag: "Event Ticketing" },
];

/** Every interactive demo in one place. All of them run in the browser; nothing is saved or sent. */
export default function DemosPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="Live demos" icon="spark" title="See it work before you sign up." lede="Fill in real QueuedToGo forms the way your customers and guests would. Nothing you type is saved, charged or sent.">
        <Link href="/demo" className="hb hb-primary hb-lg">Start with the order demo <Arrow /></Link>
        <Link href={SIGNUP} className="hb hb-glass hb-lg">Get Started Free</Link>
      </PageHero>

      <section className="pg-sec" aria-labelledby="dm-main">
        <div className="hm-in">
          <SectionHead id="dm-main" title="Try the main demos" />
          <ul className="pg-cards">
            {MAIN.map((d) => (
              <li key={d.href} className="rv">
                <Link href={d.href} className="pg-card">
                  <span className="pg-card-art"><Image src={d.shot} alt="" width={720} height={450} sizes="(max-width: 620px) 92vw, 380px" /></span>
                  <span className="pg-card-tx"><span className="pg-chip">{d.tag}</span><b>{d.title}</b><span>{d.text}</span><em>Open the demo →</em></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="dm-brands">
        <div className="hm-in">
          <SectionHead id="dm-brands" title="Sample brands" sub="Six fictional brands, each built with the same tools you get." />
          <ul className="pg-cards">
            {SHOWCASE.map((s) => (
              <li key={s.key} className="rv">
                <Link href={`/demo/sample/${s.key}`} className="pg-card">
                  <span className="pg-card-art"><Image src={`/site/samples/${s.key}.webp`} alt="" width={720} height={450} sizes="(max-width: 620px) 92vw, 380px" /></span>
                  <span className="pg-card-tx"><span className="pg-chip">{s.kind}</span><b>{s.business}: {s.label}</b><span>{s.shows}</span><em>Open the sample →</em></span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="hs-more rv"><Link href="/templates" className="hb hb-secondary">Explore Templates <Arrow /></Link></div>
        </div>
      </section>

      <CtaBand title="Ready to build your own?" secondary={{ href: "/pricing", label: "View Pricing" }} />
    </MarketingShell>
  );
}
