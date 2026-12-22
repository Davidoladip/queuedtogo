import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero } from "@/components/site/Sections";
import { STORY, storyReady } from "@/lib/marketing/story";

export const metadata: Metadata = {
  title: "Our story",
  description: "How QueuedToGo started, and why.",
  alternates: { canonical: "/about/story" },
};

/** Our Story: shows only once the owner's text is in src/lib/marketing/story.ts. */
export default function StoryPage() {
  if (!storyReady()) notFound();
  return (
    <MarketingShell>
      <PageHero eyebrow="About" icon="info" title={STORY.title} />
      <section className="pg-sec" aria-label="Our story">
        <div className="hm-in pg-prose">{STORY.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}
