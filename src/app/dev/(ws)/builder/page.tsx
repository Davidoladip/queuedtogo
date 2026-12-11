import { notFound } from "next/navigation";
import { Builder } from "@/components/builder/Builder";
import { harnessEnabled, samplePaidForm, sampleForm } from "@/app/dev/sample";
import { sampleRsvpForm } from "@/app/dev/rsvp/sample";

/** Development harness for browser tests. Returns 404 unless QTG_DEV_HARNESS=1 (never on Vercel). */
export default async function DevBuilderPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  const published = sp.published === "1";
  // ?pay=allowed (may sell, account not approved yet) or ?pay=ready; &comped=1 for a business with no fee.
  const payments = { allowed: sp.pay === "allowed" || sp.pay === "ready", ready: sp.pay === "ready", rate: sp.comped === "1" ? 0 : 0.02 };
  const initial = sp.sample === "paid" ? samplePaidForm() : sp.rsvp === "1" ? sampleRsvpForm() : sampleForm();
  return (
    <div>
      <Builder initial={initial} view={{ tab: sp.tab, el: sp.el, page: sp.page, device: sp.device }} payments={payments} orgId="7bb8b915-0b07-453d-90c3-56548f7b836f" orgSlug="demo" orgName="Demo Business"
        assetBase="/dev/assets" siteUrl="http://localhost:3000" status={published ? "live" : "draft"} publishedVersion={published ? 1 : 0}
        changedSincePublish canDelete={false} demo demoNoPlan={sp.noplan === "1"} rsvpTextsApproved={sp.texts !== "off"}
        brand={["#3346D3", "#E8633A", "#12306B", "#FFC93C"]} canEditBrand otherForms={[{ id: "11111111-1111-4111-8111-111111111111", title: "Northgate Sports Day" }]} />
    </div>
  );
}
