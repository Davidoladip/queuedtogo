import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { PageHero } from "@/components/site/Sections";
import { NavIcon } from "@/components/site/NavIcon";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Contact QueuedToGo",
  description: `Questions about QueuedToGo, help with your account or partnerships: email ${LEGAL.contactEmail}.`,
  alternates: { canonical: "/contact" },
};

/** Contact: one real inbox, plus the self-serve help most questions need. */
export default function ContactPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="Contact" icon="mail" title="Talk to a person." lede="Questions before you sign up, help with your account or a partnership idea: email us and we'll reply.">
        <a href={`mailto:${LEGAL.contactEmail}`} className="hb hb-primary hb-lg">Email {LEGAL.contactEmail}</a>
      </PageHero>
      <section className="pg-sec" aria-label="Ways to get help">
        <div className="hm-in">
          <ul className="pg-cards">
            <li className="rv"><div className="pg-card"><span className="pg-card-tx"><span className="sn-ic"><NavIcon kind="mail" /></span><b>Email</b><span><a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>. Include your business name and, for an order, its number (like QTG-1042).</span></span></div></li>
            <li className="rv"><Link href="/help" className="pg-card"><span className="pg-card-tx"><span className="sn-ic"><NavIcon kind="help" /></span><b>Help Center</b><span>Guides, tutorials and answers, any time.</span><em>Visit the Help Center →</em></span></Link></li>
            <li className="rv"><Link href="/demos" className="pg-card"><span className="pg-card-tx"><span className="sn-ic"><NavIcon kind="spark" /></span><b>Live demos</b><span>See how it works before you sign up.</span><em>Explore Live Demos →</em></span></Link></li>
          </ul>
          <p className="pg-also rv">{LEGAL.operator} · {LEGAL.address}</p>
        </div>
      </section>
    </MarketingShell>
  );
}
