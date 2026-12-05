import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SampleStage } from "@/components/demo/SampleStage";
import { SAMPLE_ASSET_BASE, isSeasonKey, seasonalSample } from "@/lib/samples/showcase";

export const metadata: Metadata = { title: "Seasonal theme sample", robots: { index: false, follow: false } };

/** The homepage's seasonal theme preview: one activation form's cover page, themed for a season or occasion. */
export default async function DemoSeasonPage({ params }: { params: Promise<{ key: string }> }) {
  const k = (await params).key;
  if (!isSeasonKey(k)) notFound();
  return (
    <div className="pf-page">
      <SampleStage form={seasonalSample(k)} stage="cover" business="Northlight Makers" assetBase={SAMPLE_ASSET_BASE} />
    </div>
  );
}
