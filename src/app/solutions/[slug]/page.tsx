import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, DemoShot, FeatureGrid, Flow, PageHero, SectionHead } from "@/components/site/Sections";
import { Arrow, NavIcon } from "@/components/site/NavIcon";
import { SOLUTION_PAGES, solutionBySlug } from "@/lib/marketing/solutions";
import { PRODUCTS, SIGNUP } from "@/lib/site-nav";

export const dynamicParams = false;
export function generateStaticParams() { return SOLUTION_PAGES.map((s) => ({ slug: s.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = solutionBySlug((await params).slug);
  if (!s) return {};
  return { title: s.title, description: s.description, alternates: { canonical: `/solutions/${s.slug}` }, openGraph: { title: s.title, description: s.description } };
}

/** One solution page: the audience's problems, how QueuedToGo solves them, features, a demo and a workflow. */
export default async function SolutionPage({ params }: { params: Promise<{ slug: string }> }) {
  const s = solutionBySlug((await params).slug);
  if (!s) notFound();
  const prods = PRODUCTS.filter((p) => s.products.some((k) => p.href.endsWith(k)));
  return (
    <MarketingShell>
      <PageHero eyebrow={s.name} icon={s.icon} title={s.headline} lede={s.lede} note="No credit card required. Build and test before you publish."
        art={<DemoShot shot={s.demo.shot} href={s.demo.href} label={s.demo.label} note={s.demo.note} priority />}>
        <Link href={SIGNUP} className="hb hb-primary hb-lg">Get Started Free <Arrow /></Link>
        <Link href={s.demo.href} className="hb hb-glass hb-lg">{s.demo.label}</Link>
      </PageHero>

      <section className="pg-sec" aria-labelledby="pg-why">
        <div className="hm-in">
          <SectionHead id="pg-why" title="Sound familiar?" />
          <div className="pg-two">
            <div className="rv">
              <h3>The challenge</h3>
              <ul className="pg-pains">{s.challenges.map((c) => <li key={c.t}><span><b>{c.t}</b><span>{c.d}</span></span></li>)}</ul>
            </div>
            <div className="rv">
              <h3>How QueuedToGo helps</h3>
              <ul className="pg-pains good">{s.solves.map((c) => <li key={c.t}><span><b>{c.t}</b><span>{c.d}</span></span></li>)}</ul>
            </div>
          </div>
        </div>
      </section>

      <section className="pg-sec mist" aria-labelledby="pg-feat">
        <div className="hm-in">
          <SectionHead id="pg-feat" title="The features you'll use most" />
          <FeatureGrid items={s.features} />
        </div>
      </section>

      <section className="pg-sec dark" aria-labelledby="pg-flow">
        <div className="hm-in">
          <SectionHead id="pg-flow" title="An example workflow" />
          <Flow steps={s.flow} />
          <div className="hs-more rv"><Link href={s.demo.href} className="hb hb-primary">{s.demo.label} <Arrow /></Link><Link href="/templates" className="hb hb-glass">Explore Templates</Link></div>
        </div>
      </section>

      <section className="pg-sec" aria-labelledby="pg-prod">
        <div className="hm-in">
          <SectionHead id="pg-prod" title="Built on" sub="The QueuedToGo products this solution uses. They share one workspace, so nothing needs copying between tools." />
          <ul className="pg-cards">
            {prods.map((p) => (
              <li key={p.href} className="rv">
                <Link href={p.href} className="pg-card"><span className="pg-card-tx">{p.icon && <span className="sn-ic"><NavIcon kind={p.icon} /></span>}<b>{p.label}</b><span>{p.desc}</span><em>Explore {p.label} →</em></span></Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand title={s.cta} secondary={{ href: "/pricing", label: "View Pricing" }} />
    </MarketingShell>
  );
}
