import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { INVITE_TOKEN } from "@/lib/invitations";

/** A personal invitation for one form, by its private token (server only; the token is the secret). */
export async function loadInvitation(formId: string, token: string) {
  if (!INVITE_TOKEN.test(token)) return null;
  const admin = adminClient();
  if (!admin) return null;
  const { data } = await admin.from("invitations")
    .select("id, org_id, name, email, party_max, opened_at, rsvp_id, rsvps(token)")
    .eq("token", token).eq("form_id", formId).maybeSingle();
  if (!data) return null;
  const r = data.rsvps as { token: string } | { token: string }[] | null;
  const rsvpToken = Array.isArray(r) ? r[0]?.token ?? null : r?.token ?? null;
  return { id: data.id, orgId: data.org_id, name: data.name, email: data.email, party_max: data.party_max, openedAt: data.opened_at, rsvpId: data.rsvp_id, rsvpToken };
}

/** The guest opened their invitation (first time only). */
export async function markInvitationOpened(id: string) {
  const admin = adminClient();
  if (!admin) return;
  await admin.from("invitations").update({ opened_at: new Date().toISOString() }).eq("id", id).is("opened_at", null);
}
