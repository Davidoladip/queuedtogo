import { Illo } from "@/components/art/Illo";
import { Masthead } from "@/components/ui/Masthead";
import type { Metadata } from "next";
import Link from "next/link";
import { canManage, requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadRsvpForms } from "@/lib/guests-data";
import { siteUrl } from "@/lib/urls";
import type { Invitation } from "@/lib/invitations";
import type { RsvpStatus } from "@/lib/rsvp";
import { InvitationsPanel } from "@/components/guests/InvitationsPanel";
import { GuestTabs } from "@/components/guests/GuestTabs";

export const metadata: Metadata = { title: "Invitations" };

/** Personal invitations for an RSVP form: who's invited, their places, sending and replies. */
export default async function InvitationsPage({ params, searchParams }: { params: Promise<{ orgSlug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  const { org } = await requireWorkspace(orgSlug);
  const supabase = await createClient();
  const forms = await loadRsvpForms(supabase, org.id);
  const form = forms.find((f) => f.id === sp.form) ?? forms[0] ?? null;

  if (!form) {
    return (
      <div>
        <Masthead sec="guests" art="rings" title={<>Personal <em>invitations</em></>} lede={<>Send personal invitations to named guests.</>} />
        <div className="panel empty" style={{ maxWidth: 720, marginInline: "auto" }}>
          <Illo kind="guests" />
          <b>No RSVP forms yet</b>
          <p className="muted">Personal invitations work with RSVP forms. Open a form, go to <b>Settings → Form type</b> and choose <b>An RSVP</b>.</p>
          <Link className="btn primary" href={`/w/${org.slug}/forms`} style={{ marginTop: 12 }}>Go to forms</Link>
        </div>
      </div>
    );
  }

  const [{ data: rows }, { data: f }, { data: o }] = await Promise.all([
    supabase.from("invitations")
      .select("id, name, email, party_max, token, sent_at, last_sent_at, send_count, opened_at, email_opt_out, rsvps(status, party_size, waitlisted)")
      .eq("org_id", org.id).eq("form_id", form.id).order("created_at").limit(2000),
    supabase.from("forms").select("slug, settings, published_config").eq("id", form.id).single(),
    supabase.from("organizations").select("email_enabled").eq("id", org.id).single(),
  ]);
  const one = <T,>(v: T | T[] | null): T | null => (Array.isArray(v) ? v[0] ?? null : v);
  const invitations: Invitation[] = (rows ?? []).map(({ rsvps, ...r }) => ({
    ...r, rsvp: one(rsvps as { status: RsvpStatus; party_size: number; waitlisted: boolean } | { status: RsvpStatus; party_size: number; waitlisted: boolean }[] | null),
  }));
  const pubRsvp = (f?.published_config as { settings?: { rsvp?: { inviteOnly?: boolean } } } | null)?.settings?.rsvp;
  const draftRsvp = (f?.settings as { rsvp?: { inviteOnly?: boolean } } | null)?.rsvp;

  return (
    <div>
      <Masthead sec="guests" art="rings" title={<>Personal <em>invitations</em></>} lede={<>{form.title}{form.status !== "live" ? ` · ${form.status === "closed" ? "closed" : "not published yet"}` : ""}</>} actions={<>{forms.length > 1 && (
          <form method="get" className="row" style={{ gap: 8, alignItems: "flex-end" }}>
            <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 13 }} className="muted">Event
              <select name="form" defaultValue={form.id}>{forms.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
            </label>
            <button className="btn">Show</button>
          </form>
        )}</>} />
      <GuestTabs orgSlug={org.slug} formId={form.id} active="invitations" />
      <InvitationsPanel
        key={form.id}
        orgSlug={org.slug}
        formId={form.id}
        linkBase={`${await siteUrl()}/f/${org.slug}/${f?.slug ?? ""}?i=`}
        invitations={invitations}
        canManage={canManage(org.role)}
        live={form.status === "live"}
        inviteOnly={pubRsvp?.inviteOnly === true}
        inviteOnlyDraft={draftRsvp?.inviteOnly === true}
        emailOn={o?.email_enabled === true}
        builderHref={`/w/${org.slug}/forms/${form.id}`}
        notificationsHref={`/w/${org.slug}/settings/messages`}
      />
    </div>
  );
}
