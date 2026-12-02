"use server";

// Personal invitations: add, edit and remove invited guests (owners and admins, enforced again by row level
// security), email their invitations or a reminder, and let a guest stop emails about an event.
import { revalidatePath } from "next/cache";
import { canManage, requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { adminClient } from "@/lib/supabase/admin";
import { isUuid } from "@/lib/board";
import { emailConfig, invitationEmail, sendEmail } from "@/lib/email";
import { formFromPublished } from "@/lib/design/fromDb";
import { whenText } from "@/lib/rsvp";
import { siteUrl } from "@/lib/urls";
import { INVITE_TOKEN, MAX_INVITE_SEATS, canEmail, inviteUrl, parseGuestLines } from "@/lib/invitations";

export type InviteResult = { ok: true; message?: string } | { ok: false; error: string };
export type SendResult = { ok: true; sent: number; skipped: { name: string; why: string }[]; failed: number; more: boolean } | { ok: false; error: string };

/** Emails one business can send as invitations per 24 hours (keeps a mistake or misuse small). */
const DAILY_LIMIT = 1000;
const PER_CALL = 200;
const path = (slug: string) => `/w/${slug}/guests/invitations`;

async function manageable(orgSlug: string) {
  const { org } = await requireWorkspace(orgSlug);
  if (!canManage(org.role)) return { error: "Only owners and admins can manage invitations." } as const;
  return { org } as const;
}

/** Add guests from pasted lines ("Name, email, seats") or one guest typed in. */
export async function addInvitations(orgSlug: string, formId: string, text: string, defaultSeats: number): Promise<InviteResult> {
  const m = await manageable(orgSlug);
  if ("error" in m) return { ok: false, error: m.error! };
  if (!isUuid(formId)) return { ok: false, error: "Choose an RSVP form first." };
  const seats = Number.isInteger(defaultSeats) && defaultSeats >= 1 && defaultSeats <= MAX_INVITE_SEATS ? defaultSeats : 1;
  const { guests, errors } = parseGuestLines(String(text ?? ""), seats);
  if (errors.length) return { ok: false, error: errors.slice(0, 3).join(" ") };
  if (!guests.length) return { ok: false, error: "Type a guest's name, or paste one guest per line." };
  const supabase = await createClient();
  // Skip people already invited to this form (by email), so pasting the same list twice is harmless.
  const emails = guests.map((g) => g.email).filter((e): e is string => !!e);
  const { data: existing } = emails.length
    ? await supabase.from("invitations").select("email").eq("form_id", formId).in("email", emails)
    : { data: [] as { email: string | null }[] };
  const taken = new Set((existing ?? []).map((r) => r.email));
  const seen = new Set<string>();
  const rows = guests.filter((g) => {
    if (!g.email) return true;
    if (taken.has(g.email) || seen.has(g.email)) return false;
    seen.add(g.email);
    return true;
  }).map((g) => ({ org_id: m.org.id, form_id: formId, name: g.name, email: g.email, party_max: g.party }));
  const skipped = guests.length - rows.length;
  if (!rows.length) return { ok: true, message: `Everyone on that list is already invited.` };
  const { error } = await supabase.from("invitations").insert(rows);
  if (error) return { ok: false, error: error.code === "P0001" ? error.message : error.code === "23505" ? "Someone on that list is already invited with the same email address." : "We couldn't add those guests. Try again." };
  revalidatePath(path(m.org.slug));
  return { ok: true, message: `Added ${rows.length} ${rows.length === 1 ? "guest" : "guests"}${skipped ? `; ${skipped} already invited` : ""}.` };
}

export async function updateInvitation(orgSlug: string, id: string, v: { name: string; email: string; seats: number }): Promise<InviteResult> {
  const m = await manageable(orgSlug);
  if ("error" in m) return { ok: false, error: m.error! };
  if (!isUuid(id)) return { ok: false, error: "That invitation isn't there any more. Reload the page." };
  const name = String(v.name ?? "").trim(), email = String(v.email ?? "").trim().toLowerCase(), seats = Number(v.seats);
  if (!name || name.length > 120) return { ok: false, error: "Enter the guest's name." };
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: "That email address doesn't look right." };
  if (!Number.isInteger(seats) || seats < 1 || seats > MAX_INVITE_SEATS) return { ok: false, error: `Places must be between 1 and ${MAX_INVITE_SEATS}.` };
  const supabase = await createClient();
  const { data, error } = await supabase.from("invitations").update({ name, email: email || null, party_max: seats }).eq("org_id", m.org.id).eq("id", id).select("id");
  if (error) return { ok: false, error: error.code === "23505" ? "Another guest on this form already has that email address." : "We couldn't save that. Try again." };
  if (!data.length) return { ok: false, error: "That invitation isn't there any more. Reload the page." };
  revalidatePath(path(m.org.slug));
  return { ok: true };
}

export async function removeInvitation(orgSlug: string, id: string): Promise<InviteResult> {
  const m = await manageable(orgSlug);
  if ("error" in m) return { ok: false, error: m.error! };
  if (!isUuid(id)) return { ok: false, error: "That invitation isn't there any more. Reload the page." };
  const supabase = await createClient();
  const { data, error } = await supabase.from("invitations").delete().eq("org_id", m.org.id).eq("id", id).select("id");
  if (error) return { ok: false, error: "We couldn't remove that invitation. Try again." };
  if (!data.length) return { ok: false, error: "That invitation isn't there any more. Reload the page." };
  revalidatePath(path(m.org.slug));
  return { ok: true };
}

/**
 * Email invitations: `ids` (or every guest not yet emailed when null). `reminder` sends "please reply" to guests
 * who haven't answered. Each guest gets at most 5 emails, not twice within 12 hours, and never after asking to stop.
 */
export async function sendInvitations(orgSlug: string, formId: string, ids: string[] | null, opts: { reminder: boolean; note: string }): Promise<SendResult> {
  const m = await manageable(orgSlug);
  if ("error" in m) return { ok: false, error: m.error! };
  if (!isUuid(formId) || (ids && (!Array.isArray(ids) || ids.length > 2000 || !ids.every(isUuid)))) return { ok: false, error: "Reload the page and try again." };
  const cfg = emailConfig();
  const admin = adminClient();
  if (!cfg || !admin) return { ok: false, error: "Email isn't set up for QueuedToGo yet, so invitations can't be sent. Copy the guests' links instead." };
  const supabase = await createClient();

  const [{ data: org }, { data: form }] = await Promise.all([
    supabase.from("organizations").select("id, name, slug, email_enabled, reply_to_email").eq("id", m.org.id).single(),
    supabase.from("forms").select("id, slug, status, published_config").eq("org_id", m.org.id).eq("id", formId).maybeSingle(),
  ]);
  if (!org || !form) return { ok: false, error: "We couldn't find that form." };
  if (!org.email_enabled) return { ok: false, error: "Turn on email in Notifications first, so QueuedToGo can email your guests." };
  if (form.status !== "live" || !form.published_config) return { ok: false, error: "Publish the form first, so the invitation links open it." };
  const model = formFromPublished(form.id, form.slug, form.published_config as Record<string, unknown>);
  if (model.settings.mode !== "rsvp") return { ok: false, error: "Personal invitations are for RSVP forms." };

  const since = new Date(Date.now() - 24 * 3600_000).toISOString();
  const { count: recent } = await admin.from("invitations").select("id", { count: "exact", head: true }).eq("org_id", org.id).gte("last_sent_at", since);
  const room = DAILY_LIMIT - (recent ?? 0);
  if (room <= 0) return { ok: false, error: `You've emailed ${DAILY_LIMIT} invitations in the last 24 hours. Try again tomorrow, or copy the links.` };

  let q = supabase.from("invitations").select("id, name, email, party_max, token, sent_at, last_sent_at, send_count, email_opt_out, rsvp_id").eq("form_id", formId).order("created_at");
  if (ids) q = q.in("id", ids);
  const { data: list, error } = await q;
  if (error) return { ok: false, error: "We couldn't load the guests. Try again." };
  const pool = (list ?? []).filter((i) => (opts.reminder ? !i.rsvp_id : ids ? !i.rsvp_id : !i.sent_at && !i.rsvp_id));
  const skipped: { name: string; why: string }[] = [];
  const ready = pool.filter((i) => {
    const c = canEmail({ ...i, rsvp: null });
    if (!c.ok) skipped.push({ name: i.name, why: c.why });
    return c.ok;
  });
  const batch = ready.slice(0, Math.min(PER_CALL, room));
  const site = await siteUrl();
  const note = String(opts.note ?? "").trim().slice(0, 500) || null;
  let sent = 0, failed = 0;
  // A few at a time: quick, without flooding the email service.
  for (let k = 0; k < batch.length; k += 5) {
    await Promise.all(batch.slice(k, k + 5).map(async (i) => {
      const url = inviteUrl(site, org.slug, form.slug, i.token);
      const mail = invitationEmail({
        business: org.name, guestName: i.name, eventTitle: model.title, when: whenText(model.eventDate, model.settings.rsvp), venue: model.venue,
        seats: i.party_max, note, url, stopUrl: `${site}/i/${i.token}/stop`, replyTo: org.reply_to_email, reminder: opts.reminder,
        accent: { bg: model.design.theme.accent, text: model.design.theme.accentText },
      });
      const res = await sendEmail(cfg, { to: i.email!, ...mail, fromName: org.name, unsubscribeUrl: `${site}/i/${i.token}/stop`, tags: { kind: opts.reminder ? "invite_reminder" : "invitation" } });
      if (!res.ok) { failed++; return; }
      sent++;
      const now = new Date().toISOString();
      await admin.from("invitations").update({ sent_at: i.sent_at ?? now, last_sent_at: now, send_count: i.send_count + 1 }).eq("id", i.id);
    }));
  }
  revalidatePath(path(org.slug));
  return { ok: true, sent, skipped, failed, more: ready.length > batch.length };
}

/** A guest asks not to be emailed about this event any more (from the link in the email). */
export async function stopInvitationEmails(token: string): Promise<InviteResult> {
  if (!INVITE_TOKEN.test(String(token))) return { ok: false, error: "That link isn't valid." };
  const admin = adminClient();
  if (!admin) return { ok: false, error: "We couldn't save that right now. Try again later." };
  const { data, error } = await admin.from("invitations").update({ email_opt_out: true }).eq("token", token).select("id");
  if (error || !data?.length) return { ok: false, error: "That link isn't valid." };
  return { ok: true };
}
