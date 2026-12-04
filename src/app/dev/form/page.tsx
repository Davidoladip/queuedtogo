import { notFound } from "next/navigation";
import { FormRenderer } from "@/components/form/FormRenderer";
import { DemoOrderForm } from "./DemoOrderForm";
import { applyHoliday } from "@/lib/design/holidays-apply";
import { blankField, normalizeField } from "@/lib/design/engine";
import { harnessEnabled, samplePaidForm, sampleForm } from "@/app/dev/sample";

/** Development harness: the public renderer with the sample form. 404 unless QTG_DEV_HARNESS=1. */
export default async function DevFormPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  const form = sp.sample === "paid" ? samplePaidForm() : sampleForm();
  if (sp.fee === "business") form.settings.pay.feePayer = "business";
  const feeRate = sp.sample === "paid" ? 0.02 : 0;
  // ?left=low: 3 General left and VIP sold out, as the public form would report.
  const ticketsLeft = sp.left === "low" ? { tt_general01: 3, tt_vip000001: 0 } : null;
  if (sp.gate === "1") form.design.adv.disableUntilValid = true;
  // ?holiday=christmas: a holiday theme with its animated background.
  if (sp.holiday) applyHoliday(form, sp.holiday);
  // ?icons=1 (or many): an Icon choice question before the last block.
  if (sp.chars) form.fields.splice(1, 0, normalizeField({ ...blankField(sp.chars === "long" ? "long" : "short"), id: "nick", label: "Name tag text", required: true,
    config: { maxChars: 12, minChars: sp.chars === "min" ? 3 : undefined, showCount: sp.count !== "off" } })!);
  if (sp.icons) form.fields.splice(2, 0, normalizeField({ ...blankField("icons"), id: "vibe", label: "How are you feeling?", required: true, config: { icons: ["love", "star", "kiss", "party"], multiple: sp.icons === "many", iconStyle: sp.iconstyle, iconColors: sp.iconcolors ? ["#E0244F", "", "#C9A227", "#7A3FD6"] : undefined } })!);
  return (
    <div className="pf-page">
      {sp.ordering === "off" ? <FormRenderer form={form} assetBase="/dev/assets" mode="live" businessName="Demo Business" feeRate={feeRate} ticketsLeft={ticketsLeft} /> : <DemoOrderForm form={form} feeRate={feeRate} ticketsLeft={ticketsLeft} />}
    </div>
  );
}
