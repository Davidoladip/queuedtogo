import type { Metadata } from "next";
import { DemoBar } from "@/components/demo/DemoBar";
import { SampleStage } from "@/components/demo/SampleStage";
import { SAMPLE_ASSET_BASE, showcaseByKey } from "@/lib/samples/showcase";

export const metadata: Metadata = {
  title: "Demo: holiday activation order form",
  description: "Try a QueuedToGo order form for a fictional holiday pop-up. Nothing you type is saved.",
  robots: { index: false, follow: true },
};

/** The main demo behind "Try the demo": the holiday activation sample, from its cover page. */
export default async function DemoOrderPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const s = showcaseByKey("holiday")!;
  return (
    <div className="pf-page">
      {(await searchParams).frame !== "1" && <DemoBar current="sample" note={`${s.business} is a fictional brand. Order as a guest would; nothing you type is saved or sent.`} />}
      <SampleStage form={s.build()} stage="cover" business={s.business} assetBase={SAMPLE_ASSET_BASE} />
    </div>
  );
}
