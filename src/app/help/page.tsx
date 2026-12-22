import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { PageHero, SectionHead } from "@/components/site/Sections";
import { NavIcon } from "@/components/site/NavIcon";
import { TUTORIALS } from "@/lib/marketing/tutorials";
import { LEGAL } from "@/lib/legal";
import type { NavIcon as Kind } from "@/lib/site-nav";

export const metadata: Metadata = {
  title: "Help Center",
  description: "Guides, tutorials and answers for QueuedToGo: getting started, orders, tickets, invitations, payments and texts.",
  alternates: { canonical: "/help" },
};

const HUBS: { href: string; icon: Kind; title: string; text: string }[] = [
  { href: "/getting-started", icon: "rocket", title: "Getting started", text: "From sign-up to a live form in five steps." },
  { href: "/tutorials", icon: "book", title: "Tutorials", text: "Step-by-step guides for common jobs." },
  { href: "/faq", icon: "faq", title: "FAQ", text: "Plans, texts, payments and more." },
  { href: "/templates", icon: "spark", title: "Templates", text: "Working forms to start from." },
  { href: "/demos", icon: "orders", title: "Live demos", text: "Try every part as a guest would." },
  { href: "/contact", icon: "mail", title: "Contact us", text: "Still stuck? Email us." },
];

/** The help hub: where to start, the guides, and a way to reach a person. */
export default function HelpPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="Help Center" icon="help" title="How can we help?" lede="Guides for every part of QueuedToGo, from your first form to event day." />
      <section className="pg-sec" aria-labelledby="hc-start">
        <div className="hm-in">
          <SectionHead id="hc-start" title="Start here" />
          <ul className="pg-cards">
            {HUBS.map((h) => (
              <li key={h.href} className="rv"><Link href={h.href} className="pg-card"><span className="pg-card-tx"><span className="sn-ic"><NavIcon kind={h.icon} /></span><b>{h.title}</b><span>{h.text}</span><em>Open →</em></span></Link></li>
            ))}
          </ul>
        </div>
      </section>
      <section className="pg-sec mist" aria-labelledby="hc-pop">
        <div className="hm-in">
          <SectionHead id="hc-pop" title="Popular guides" />
          <ul className="pg-feats">
            {TUTORIALS.map((t) => (
              <li key={t.id} className="pg-feat rv"><span className="pg-chip">{t.product}</span><h3><Link href={`/tutorials#${t.id}`} className="pg-flat">{t.title}</Link></h3><p>{t.summary}</p></li>
            ))}
          </ul>
          <p className="pg-also rv">Can&apos;t find it? Email <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> and a person will reply.</p>
        </div>
      </section>
    </MarketingShell>
  );
}
