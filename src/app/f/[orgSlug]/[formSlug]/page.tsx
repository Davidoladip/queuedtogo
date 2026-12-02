import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { after } from "next/server";
import { INVITE_TOKEN, personalize } from "@/lib/invitations";
import { loadInvitation, markInvitationOpened } from "@/server/invitations";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import { assetBaseFor } from "@/lib/design/engine";
import { formFromPublished } from "@/lib/design/fromDb";
import { PublicOrderForm } from "./PublicOrderForm";
import { rsvpTextsApproved } from "@/lib/rsvp-texts";
import { formIsPaid } from "@/lib/pricing";
import { loadPaymentsStatus } from "@/lib/payments-data";
import { adminClient } from "@/lib/supabase/admin";

/** The business's platform fee rate, for the fee line on paid forms. */
async function feeRateFor(orgSlug: string): Promise<number> {
  const admin = adminClient();
  if (!admin) return 0;
  const { data: org } = await admin.from("organizations").select("id").eq("slug", orgSlug).maybeSingle();
  return org ? (await loadPaymentsStatus(org.id)).rate : 0;
}

type PublicForm = {
  free_plan?: boolean;
  /** Paid forms: tickets left per limited ticket type. */
  tickets_left?: Record<string, number> | null;
  form_id: string; org_name: string; org_slug: string; status: "live" | "closed"; version: number | null; config: Record<string, unknown> | null; title?: string;
  /** RSVP forms only: replies closed (deadline passed) or the event is full with no waitlist. */
  rsvp?: { closed: boolean; full: boolean } | null;
};

const SLUG = /^[a-z0-9][a-z0-9-]{0,58}[a-z0-9]$/;

const load = cache(async (orgSlug: string, formSlug: string): Promise<PublicForm | null> => {
  if (!SLUG.test(orgSlug) || !SLUG.test(formSlug)) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_public_form", { p_org_slug: orgSlug, p_form_slug: formSlug });
  if (error) throw new Error(error.message);
  return (data as PublicForm | null) ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ orgSlug: string; formSlug: string }> }): Promise<Metadata> {
  const { orgSlug, formSlug } = await params;
  const form = await load(orgSlug, formSlug);
  const title = typeof form?.config?.title === "string" ? form.config.title : "Order form";
  return { title: form ? `${title} · ${form.org_name}` : "Order form", robots: { index: false } };
}

/** Public order form. Renders only the published snapshot, never the draft. */
export default async function PublicFormPage({ params, searchParams }: { params: Promise<{ orgSlug: string; formSlug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { orgSlug, formSlug } = await params;
  const sp = await searchParams;
  const form = await load(orgSlug, formSlug);
  if (!form) notFound();
  // A closed form has no config in the response; show its heading from a minimal model.
  const model = formFromPublished(form.form_id, formSlug, form.config ?? { title: "Order form" });
  const rsvp = form.rsvp ?? null;

  // A personal invitation (?i=<token>): the guest's name, seats and greeting. Once they've replied, the link
  // opens their RSVP instead.
  const isRsvp = model.settings.mode === "rsvp";
  const tok = typeof sp.i === "string" && INVITE_TOKEN.test(sp.i) ? sp.i : null;
  let view = model;
  let invitation: { token: string; greeting: string; prefill: Record<string, string> } | null = null;
  if (tok && isRsvp && form.status === "live") {
    const inv = await loadInvitation(form.form_id, tok);
    if (inv?.rsvpToken) redirect(`/r/${inv.rsvpToken}`);
    if (inv) {
      const p = personalize(model, inv);
      view = p.form;
      invitation = { token: tok, ...p.invitee };
      if (!inv.openedAt) after(() => markInvitationOpened(inv.id));
    }
  }
  const inviteOnly = isRsvp && model.settings.rsvp.inviteOnly && !invitation;

  const closedMessage = form.status === "closed"
    ? rsvp ? `${form.org_name} is no longer taking RSVPs through this form.` : `${form.org_name} is no longer taking orders through this form.`
    : rsvp?.closed ? "RSVPs for this event have closed."
      : rsvp?.full ? "Sorry, this event is full."
        : inviteOnly ? (tok ? `This invitation link isn't working. Check you opened the whole link, or ask ${form.org_name} to send it again.` : `This event is by invitation only. Open the personal link from your invitation to reply.`)
          : null;
  return (
    <div className="pf-page">
      <PublicOrderForm
        form={view}
        orgSlug={orgSlug}
        formSlug={formSlug}
        orgName={form.org_name}
        assetBase={assetBaseFor(env.supabaseUrl)}
        version={form.version ?? undefined}
        orderingOn={Boolean(process.env.SUPABASE_SECRET_KEY)}
        closedMessage={closedMessage}
        rsvpTexts={rsvpTextsApproved()}
        freePlan={form.free_plan === true}
        feeRate={form.config && formIsPaid(model) ? await feeRateFor(orgSlug) : 0}
        ticketsLeft={form.tickets_left ?? null}
        checkoutCanceled={sp.checkout === "canceled"}
        invitation={invitation}
      />
    </div>
  );
}
