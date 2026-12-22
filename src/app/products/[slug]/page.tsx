import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, DemoShot, FeatureGrid, Flow, PageHero, SectionHead, TemplateCards } from "@/components/site/Sections";
import { Arrow, NavIcon } from "@/components/site/NavIcon";
import { PRODUCT_PAGES, productBySlug } from "@/lib/marketing/products";
import { SIGNUP, SOLUTIONS } from "@/lib/site-nav";

export const dynamicParams = false;
export function generateStaticParams() { return PRODUCT_PAGES.map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = productBySlug((await params).slug);
  if (!p) return {};
  return { title: p.title, description: p.description, alternates: { canonical: `/products/${p.slug}` }, openGraph: { title: p.title, description: p.description } };
}

/** One of the three product pages: Live Orders, Event Ticketing, Digital Invitations. */
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const p = productBySlug((await params).slug);
  if (!p) notFound();
  const others = PRODUCT_PAGES.filter((x) => x.slug !== p.slug);
  const sols = SOLUTIONS.filter((s) => p.solutions.includes(s.href));
  return (
    <MarketingShell>
      <PageHero eyebrow={p.name} icon={p.icon} title={p.headline} lede={p.lede} note="No credit card required. Build and test before you publish."
        art={<DemoShot shot={p.demo.shot} href={p.demo.href} label={p.demo.label} note={p.demo.note} priority />}>
        <Link href={SIGNUP} className="hb hb-primary hb-lg">Get Started Free <Arrow /></Link>
        <Link href={p.demo.href} className="hb hb-glass hb-lg">{p.demo.label}</Link>
      </PageHero>

      <section className="pg-sec" aria-labelledby="pg-feat">
        <div className="hm-in">
          <SectionHead id="pg-feat" title="Everything it does" sub={`What you get with ${p.name}, ready to use today.`} />
          <FeatureGrid items={p.features} />
        </div>
      </section>

      <section className="pg-sec dark" aria-labelledby="pg-flow">
        <div className="hm-in">
          <SectionHead id="pg-flow" title="How it works on the day" />
          <Flow steps={p.flow} />
          <div className="hs-more rv">
            <Link href={p.demo.href} className="hb hb-primary">{p.demo.label} <Arrow /></Link>
            {p.extraDemos.map((d) => <Link key={d.href} href={d.href} className="hb hb-glass">{d.label}</Link>)}
          </div>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="pg-tpl">
        <div className="hm-in">
          <SectionHead id="pg-tpl" title="Start from a template" sub="Every template is a complete, working form. Open one to try it as a guest would." />
          <TemplateCards group={p.templateGroup} />
          <div className="hs-more rv"><Link href="/templates" className="hb hb-secondary">Explore Templates <Arrow /></Link><Link href="/pricing" className="hb hb-secondary">View Pricing</Link></div>
        </div>
      </section>

      <section className="pg-sec" aria-labelledby="pg-who">
        <div className="hm-in">
          <SectionHead id="pg-who" title="Who it's for" />
          <ul className="pg-cards">
            {sols.map((s) => (
              <li key={s.href} className="rv">
                <Link href={s.href} className="pg-card"><span className="pg-card-tx">{s.icon && <span className="sn-ic"><NavIcon kind={s.icon} /></span>}<b>{s.label}</b><span>{s.desc}</span><em>See how →</em></span></Link>
              </li>
            ))}
          </ul>
          <p className="pg-also rv">Works together with {others.map((o, i) => <span key={o.slug}>{i ? " and " : ""}<Link href={`/products/${o.slug}`}>{o.name}</Link></span>)}: one platform, one workspace.</p>
        </div>
      </section>

      <CtaBand title={`Run your next event with ${p.name}.`} />
    </MarketingShell>
  );
}
