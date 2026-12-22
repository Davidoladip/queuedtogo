import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { MarketingShell } from "@/components/site/MarketingShell";
import { CtaBand, PageHero } from "@/components/site/Sections";
import { STORY, storyReady } from "@/lib/marketing/story";

export const metadata: Metadata = {
  title: "Our story: born from courage, built for excellence",
  description: "How a live event embroidery business led to QueuedToGo: affordable, flexible tools so every small business, host and creative can deliver a branded experience where every detail matters.",
  alternates: { canonical: "/about/story" },
};

/** Our Story: shows only once the owner's text is in src/lib/marketing/story.ts. */
export default function StoryPage() {
  if (!storyReady()) notFound();
  return (
    <MarketingShell>
      <PageHero eyebrow="Our story" icon="book" title={STORY.title} lede={STORY.lede} />
      <section className="pg-sec" aria-label="Our story">
        <div className="hm-in pg-prose pg-story">
          {STORY.paragraphs.map((p, i) => STORY.quotes.includes(p)
            ? <blockquote key={i} className="pg-quote"><p>{p}</p></blockquote>
            : <p key={i}>{p}</p>)}
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}
