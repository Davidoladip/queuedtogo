import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero, SectionHead } from "@/components/site/Sections";
import { Arrow } from "@/components/site/NavIcon";
import { TEMPLATES, TEMPLATE_GROUPS } from "@/lib/templates";
import { SEASONS, SEASON_KEYS } from "@/lib/samples/showcase";
import { SIGNUP } from "@/lib/site-nav";

export const metadata: Metadata = {
  title: "Templates: order forms, ticketing pages and invitations",
  description: "Ready-made QueuedToGo templates for market stalls, live personalization, food trucks, concerts, workshops, weddings, birthdays and more. Try each one as a guest would.",
  alternates: { canonical: "/templates" },
};

/** Every starter template, grouped by what it does, each opening its working demo. */
export default function TemplatesPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="Templates" icon="book" title="Start from a template, make it yours." lede="Every template is a complete, working form with questions, colours, fonts and a cover page. Try one as a guest would, then pick it when you create your first form.">
        <Link href={SIGNUP} className="hb hb-primary hb-lg">Get Started Free <Arrow /></Link>
        <Link href="/demos" className="hb hb-glass hb-lg">Explore Live Demos</Link>
      </PageHero>

      {TEMPLATE_GROUPS.map((g, gi) => (
        <section key={g.key} id={g.key} className={`pg-sec${gi % 2 ? " mist" : ""}`} aria-labelledby={`tpl-${g.key}`}>
          <div className="hm-in">
            <SectionHead id={`tpl-${g.key}`} title={g.title} sub={g.blurb} />
            <ul className="pg-cards">
              {TEMPLATES.filter((t) => t.group === g.key).map((t) => (
                <li key={t.key} className="rv">
                  <Link href={`/demo/template/${t.key}`} className="pg-card">
                    <span className="pg-card-art"><Image src={`/site/templates/${t.key}.webp`} alt={`The ${t.name} template on a phone.`} width={720} height={450} sizes="(max-width: 620px) 92vw, 380px" /></span>
                    <span className="pg-card-tx"><b>{t.name}</b><span>{t.blurb}</span><em>Try this template →</em></span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ))}

      <section className="pg-sec" aria-labelledby="tpl-season">
        <div className="hm-in">
          <SectionHead id="tpl-season" title="Seasonal themes" sub="Dress any form for the occasion with a scene, colours, fonts and a gentle animated background." />
          <ul className="pg-toc rv">
            {SEASON_KEYS.map((k) => <li key={k}><Link href={`/demo/season/${k}`}>{SEASONS[k].label}</Link></li>)}
          </ul>
          <p className="pg-also rv">Using a template: create your account, then choose it under <b>Forms</b> when you make a new form. You can change every question, colour and picture afterwards.</p>
        </div>
      </section>

      <CtaBand title="Find your template, then make it yours." secondary={{ href: "/demos", label: "Explore Live Demos" }} />
    </MarketingShell>
  );
}
