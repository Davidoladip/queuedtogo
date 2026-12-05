"use client";

import { FormRenderer } from "@/components/form/FormRenderer";
import type { FormModel } from "@/lib/design/engine";
import { checkSubmission } from "@/lib/submission";

export type Stage = "cover" | "form" | "thanks";

/**
 * One page of a sample form, rendered by the real form renderer:
 * - cover: the live form from its cover page (and envelope), so the open button really opens it;
 * - form: the live form without the cover, ready to fill in;
 * - thanks: the real thank-you page, labelled as a sample.
 * Answers are checked exactly like a real form, but nothing is saved or sent.
 */
export function SampleStage({ form, stage, business, assetBase }: { form: FormModel; stage: Stage; business: string; assetBase: string }) {
  if (stage === "thanks") {
    return (
      <div className="pf-sample-thanks">
        <FormRenderer form={form} assetBase={assetBase} mode="edit" businessName={business} showThanks previewRsvp={{ status: "yes", waitlisted: false }} />
      </div>
    );
  }
  const shown = stage === "form" ? { ...form, settings: { ...form.settings, cover: { ...form.settings.cover, on: false } } } : form;
  return (
    <FormRenderer form={shown} assetBase={assetBase} mode="live" businessName={business} version={1}
      onSubmitOrder={async (fd) => {
        await new Promise((r) => setTimeout(r, 300));
        const c = checkSubmission(shown, fd);
        if (!c.ok) return { ok: false, message: c.message, errors: c.errors };
        if (c.rsvp) return { ok: true, rsvp: { status: c.rsvp.status, waitlisted: false, party: c.rsvp.party, name: c.customer.name, manageUrl: null, icsUrl: null, googleUrl: null } };
        return { ok: true, number: 1042, trackingUrl: `${location.origin}/demo/track` };
      }} />
  );
}
