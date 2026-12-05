import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoBar } from "@/components/demo/DemoBar";
import { SampleStage, type Stage } from "@/components/demo/SampleStage";
import { SAMPLE_ASSET_BASE, showcaseByKey } from "@/lib/samples/showcase";

type Props = { params: Promise<{ key: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const s = showcaseByKey((await params).key);
  return {
    title: s ? `Sample form: ${s.label}` : "Sample form",
    description: "A sample QueuedToGo form for a fictional brand. Fill it in as a guest would; nothing you type is saved.",
    robots: { index: false, follow: true },
  };
}

/** A showcase sample as a working demo. ?frame=1: inside the homepage preview. ?view=cover|form|thanks: which page. */
export default async function DemoSamplePage({ params, searchParams }: Props) {
  const s = showcaseByKey((await params).key);
  if (!s) notFound();
  const sp = await searchParams;
  const stage: Stage = sp.view === "form" || sp.view === "thanks" ? sp.view : "cover";
  return (
    <div className="pf-page">
      {sp.frame !== "1" && <DemoBar current="sample" note={`${s.business} is a fictional brand. This ${s.label.toLowerCase()} sample shows what you can build; nothing you type is saved or sent.`} />}
      <SampleStage form={s.build()} stage={stage} business={s.business} assetBase={SAMPLE_ASSET_BASE} />
    </div>
  );
}
