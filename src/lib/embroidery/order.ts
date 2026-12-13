// What to letter for an order: for each personalization question with a live mock-up, the customer's text,
// and the font, thread colour, size and item their answers point to (the same rules as the live preview).
import type { SupabaseClient } from "@supabase/supabase-js";
import { FONTS, type FormModel } from "@/lib/design/engine";
import { FONT_CATALOG } from "@/lib/design/fonts";
import { formFromPublished, formFromRows } from "@/lib/design/fromDb";
import { mockChoice, mockupFields, resolveFontKey } from "@/lib/design/mockup";
import type { Answer } from "@/lib/submission";

export type OrderLettering = {
  fieldId: string;
  label: string;
  text: string;
  /** Catalogue key of the font ("head"/"body" already resolved). */
  font: string;
  fontLabel: string;
  /** Thread colour, #RRGGBB. */
  color: string;
  /** Capital-letter height, mm. */
  mm: number;
  /** The item it goes on, if the form asks. */
  item: string | null;
};

const val = (a: Answer | undefined) =>
  !a || a.value == null ? null : Array.isArray(a.value) ? (a.value[0] != null ? String(a.value[0]) : null) : typeof a.value === "object" ? null : String(a.value);

/** The lettering to produce for an order's answers (empty answers are skipped). */
export function orderLettering(form: FormModel, answers: Record<string, Answer>): OrderLettering[] {
  return mockupFields(form).flatMap((f) => {
    const mk = f.config.mockup!;
    const text = (val(answers[f.id]) ?? "").trim();
    if (!text) return [];
    const pick = mockChoice(form, mk, { text, item: val(answers[mk.items ?? ""]), font: val(answers[mk.fontFrom ?? ""]), color: val(answers[mk.colorFrom ?? ""]) });
    const font = resolveFontKey(form, pick.font, FONTS);
    return [{
      fieldId: f.id, label: f.label || "Personalization", text, font, fontLabel: FONT_CATALOG[font]?.label ?? font,
      color: pick.color, mm: mk.mm, item: pick.item?.label || null,
    }];
  });
}

/**
 * An order's lettering, loaded with the signed-in member's own database access (row-level security keeps it to
 * their workspace). Uses the published form the customer saw, or the draft if it was never published.
 */
export async function loadOrderLettering(db: SupabaseClient, orgId: string, jobId: string): Promise<{ number: number; items: OrderLettering[] } | null> {
  const { data: job } = await db.from("jobs").select("number, form_id, submission_id").eq("org_id", orgId).eq("id", jobId).maybeSingle();
  if (!job?.form_id || !job.submission_id) return job ? { number: job.number, items: [] } : null;
  const [{ data: sub }, { data: frm }] = await Promise.all([
    db.from("form_submissions").select("answers").eq("org_id", orgId).eq("id", job.submission_id).maybeSingle(),
    db.from("forms").select("*").eq("org_id", orgId).eq("id", job.form_id).maybeSingle(),
  ]);
  if (!sub || !frm) return { number: job.number, items: [] };
  let form: FormModel;
  if (frm.published_config && typeof frm.published_config === "object") form = formFromPublished(frm.id, frm.slug, frm.published_config as Record<string, unknown>);
  else {
    const { data: fields } = await db.from("form_fields").select("*").eq("org_id", orgId).eq("form_id", frm.id).order("position");
    form = formFromRows(frm, fields ?? []);
  }
  return { number: job.number, items: orderLettering(form, (sub.answers ?? {}) as Record<string, Answer>) };
}

/** A safe file name, e.g. "QTG-1087-EAO". */
export const letteringFileName = (num: number, text: string) =>
  `QTG-${num}-${text.replace(/[^A-Za-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24) || "lettering"}`;
