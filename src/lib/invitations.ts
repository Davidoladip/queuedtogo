/**
 * Personal invitations: a named guest (or household) with their own link, seat limit and greeting.
 * Pure helpers shared by the public form, the server and the Invitations page.
 */
import type { FormModel } from "./design/engine";
import type { RsvpStatus } from "./rsvp";

export const INVITE_TOKEN = /^[0-9a-f]{64}$/;
export const MAX_INVITE_SEATS = 20;
export const MAX_PASTE = 500;
/** How often one invitation can be emailed: at most this many times, and not again within 12 hours. */
export const MAX_SENDS = 5;
export const RESEND_GAP_MS = 12 * 3600_000;

export type Invitation = {
  id: string; name: string; email: string | null; party_max: number; token: string;
  sent_at: string | null; last_sent_at: string | null; send_count: number; opened_at: string | null; email_opt_out: boolean;
  rsvp: { status: RsvpStatus; party_size: number; waitlisted: boolean } | null;
};

export type InviteState = "draft" | "sent" | "opened" | "yes" | "no" | "maybe" | "waitlist";
export function inviteState(i: Pick<Invitation, "sent_at" | "opened_at" | "rsvp">): InviteState {
  if (i.rsvp) return i.rsvp.waitlisted ? "waitlist" : i.rsvp.status;
  if (i.opened_at) return "opened";
  return i.sent_at ? "sent" : "draft";
}
export const STATE_LABEL: Record<InviteState, string> = {
  draft: "Not sent", sent: "Sent", opened: "Opened", yes: "Going", no: "Not going", maybe: "Maybe", waitlist: "Waitlist",
};

/** The private link for one invitation. */
export const inviteUrl = (site: string, orgSlug: string, formSlug: string, token: string) => `${site}/f/${orgSlug}/${formSlug}?i=${token}`;

/** Whether an invitation can be emailed now (and if not, why). */
export function canEmail(i: Pick<Invitation, "email" | "email_opt_out" | "send_count" | "last_sent_at" | "rsvp">, now = Date.now()): { ok: true } | { ok: false; why: string } {
  if (!i.email) return { ok: false, why: "No email address" };
  if (i.email_opt_out) return { ok: false, why: "Asked not to be emailed" };
  if (i.send_count >= MAX_SENDS) return { ok: false, why: `Already emailed ${MAX_SENDS} times` };
  if (i.last_sent_at && now - Date.parse(i.last_sent_at) < RESEND_GAP_MS) return { ok: false, why: "Emailed in the last 12 hours" };
  return { ok: true };
}

/** The form field that holds the guest's name (the same rule the server uses for the customer's name). */
export function nameFieldOf(form: FormModel) {
  const shorts = form.fields.filter((f) => f.type === "short");
  return shorts.find((f) => /name/i.test(f.label)) ?? shorts[0] ?? null;
}

/**
 * The form as one guest sees it: their name on the envelope, at most their seats, and a greeting.
 * Returns the greeting and the answers to fill in, for the renderer.
 */
export function personalize(form: FormModel, inv: { name: string; email: string | null; party_max: number }) {
  const f = structuredClone(form);
  if (f.settings.cover?.envelope?.on) f.settings.cover.envelope.front = inv.name.slice(0, 80);
  for (const q of f.fields) if (q.type === "rsvp") q.config.partyMax = Math.max(1, Math.min(q.config.partyMax ?? 1, inv.party_max));
  const seats = inv.party_max > 1 && f.fields.some((q) => q.type === "rsvp" && (q.config.partyMax ?? 1) > 1)
    ? ` we've saved ${inv.party_max} places for you.` : "";
  const prefill: Record<string, string> = {};
  const nf = nameFieldOf(f);
  if (nf) prefill[nf.id] = inv.name;
  const ef = f.fields.find((q) => q.type === "email");
  if (ef && inv.email) prefill[ef.id] = inv.email;
  return { form: f, invitee: { greeting: `Dear ${inv.name},${seats}`, prefill } };
}

export type GuestLine = { name: string; email: string | null; party: number };
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * Guests pasted one per line: "Name, email, seats" (email and seats optional, in any order after the name;
 * commas or tabs between them, so a spreadsheet column copy works).
 */
export function parseGuestLines(text: string, defaultSeats = 1): { guests: GuestLine[]; errors: string[] } {
  const guests: GuestLine[] = [], errors: string[] = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > MAX_PASTE) errors.push(`Paste up to ${MAX_PASTE} guests at a time.`);
  lines.slice(0, MAX_PASTE).forEach((line, k) => {
    const parts = line.split(/\t|,|;/).map((p) => p.trim()).filter(Boolean);
    const name = parts.shift() ?? "";
    let email: string | null = null, party = defaultSeats;
    for (const p of parts) {
      if (EMAIL.test(p)) email = p.toLowerCase();
      else if (/^\d{1,2}$/.test(p)) party = Number(p);
      else { errors.push(`Line ${k + 1}: "${p}" isn't an email address or a number of seats.`); return; }
    }
    if (!name || name.length > 120 || EMAIL.test(name)) { errors.push(`Line ${k + 1}: start with the guest's name.`); return; }
    if (party < 1 || party > MAX_INVITE_SEATS) { errors.push(`Line ${k + 1}: seats must be between 1 and ${MAX_INVITE_SEATS}.`); return; }
    guests.push({ name, email, party });
  });
  return { guests, errors };
}
