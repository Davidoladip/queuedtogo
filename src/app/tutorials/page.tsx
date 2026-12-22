import Link from "next/link";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero } from "@/components/site/Sections";
import { TUTORIALS } from "@/lib/marketing/tutorials";

export const metadata: Metadata = {
  title: "Tutorials: step-by-step guides for QueuedToGo",
  description: "How to take QR code orders, collect personalization with a live preview, send automatic updates, sell tickets, send invitations, check guests in and print 4×6 tickets.",
  alternates: { canonical: "/tutorials" },
};

/** Every tutorial on one page, each with its own anchor so the Help Center can link straight to it. */
export default function TutorialsPage() {
  return (
    <MarketingShell>
      <PageHero eyebrow="Tutorials" icon="book" title="Step-by-step guides." lede="Short, practical walkthroughs for the jobs people do most in QueuedToGo." />
      <section className="pg-sec" aria-label="Tutorials">
        <div className="hm-in">
          <ul className="pg-toc" aria-label="Jump to a tutorial">{TUTORIALS.map((t) => <li key={t.id}><a href={`#${t.id}`}>{t.title}</a></li>)}</ul>
          <div className="pg-prose">
            {TUTORIALS.map((t) => (
              <article key={t.id} id={t.id} className="pg-tut" aria-labelledby={`${t.id}-h`}>
                <span className="pg-chip">{t.product}</span>
                <h2 id={`${t.id}-h`}>{t.title}</h2>
                <p>{t.summary}</p>
                <ol>{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                {t.tip && <p className="pg-tip"><b>Tip:</b> {t.tip}</p>}
                {t.demo && <p><Link href={t.demo.href}>{t.demo.label} →</Link></p>}
              </article>
            ))}
          </div>
        </div>
      </section>
      <CtaBand title="Try it on your own event." secondary={{ href: "/help", label: "Visit the Help Center" }} />
    </MarketingShell>
  );
}
