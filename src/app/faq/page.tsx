import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero } from "@/components/site/Sections";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ } from "@/lib/faq";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = {
  title: "Frequently asked questions",
  description: "Answers about QueuedToGo plans, event passes, texts, payments, tickets, team members and how customers order.",
  alternates: { canonical: "/faq" },
};

/** The FAQ (the same list the homepage shows), marked up for search engines. */
export default function FaqPage() {
  const ld = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
  return (
    <MarketingShell>
      <JsonLd data={ld} />
      <PageHero eyebrow="FAQ" icon="faq" title="Frequently asked questions." lede="Plans, texts, payments and how your customers use it." />
      <section className="pg-sec" aria-label="Questions and answers">
        <div className="hm-in pg-prose">
          <div className="pg-faq">{FAQ.map((f) => <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>)}</div>
          <p className="pg-also">Didn&apos;t find your answer? See the <Link href="/tutorials">tutorials</Link> or email <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>.</p>
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}
