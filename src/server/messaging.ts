import "server-only";
// Sends queued customer updates (texts and emails) and team alerts. The database queues them
// (queue_customer_message); this claims each one before sending so two servers can never send the
// same message, retries temporary failures, and records the result. Uses the service-role client
// because messages are written only by the server; every query is still limited to one business.
import { adminClient } from "@/lib/supabase/admin";
import { explainError, renderSms, sendSms, twilioConfig, type TwilioConfig } from "@/lib/sms";
import { customerEmail, emailConfig, explainEmailError, rsvpEmail, sendEmail, teamAlertEmail, testEmail, type EmailConfig } from "@/lib/email";
import { formFromPublished } from "@/lib/design/fromDb";
import { RSVP_KEYS, eventTimes, googleCalendarUrl, quietHours, rsvpHeadline, rsvpSms, shortWhen, whenText, type RsvpStatus } from "@/lib/rsvp";
import { rsvpTextsApproved } from "@/lib/rsvp-texts";
import type { FormModel } from "@/lib/design/engine";

const MAX_ATTEMPTS = 3;
const MAX_AGE_MS = 24 * 3600_000;

type Admin = NonNullable<ReturnType<typeof adminClient>>;
type Row = {
  id: string; org_id: string; job_id: string | null; kind: string; channel: string; to_address: string | null; template: string | null;
  body: string | null; subject: string | null; attempts: number; created_at: string; customer_id: string | null;
  jobs: { id: string; number: number; tracking_token: string; summary: string | null; title: string; form_id?: string | null; forms: { title: string } | null } | null;
  customers: { name: string | null } | null;
  organizations: { name: string; slug: string; reply_to_email: string | null; timezone?: string } | null;
  workflow_stages: { name: string } | null;
  rsvps?: { id: string; token: string; name: string | null; status: RsvpStatus; party_size: number; waitlisted: boolean; form_id: string; sms_consent?: boolean } | null;
};
type Deps = { admin?: Admin | null; cfg?: TwilioConfig | null; email?: EmailConfig | null; fetchImpl?: typeof fetch; rsvpTexts?: boolean; now?: Date; /** Texts left (null = no limit), used for every message instead of looking up the plan or pass. */ textsLeft?: number | null };
const RSVP_KINDS = new Set(["rsvp_confirmation", "rsvp_reminder", "rsvp_promoted"]);
type Outcome =
  | { kind: "sent"; providerId: string; body: string; subject?: string }
  | { kind: "skip"; reason: string }
  | { kind: "error"; code: string; message: string; retry: boolean; body?: string; subject?: string };

export function siteBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

const SELECT = "id, org_id, job_id, kind, channel, to_address, template, body, subject, attempts, created_at, customer_id, jobs(id, number, tracking_token, summary, title, form_id, forms(title)), customers(name), organizations(name, slug, reply_to_email, timezone), workflow_stages(name), rsvps(id, token, name, status, party_size, waitlisted, form_id, sms_consent)";

/** Sends this business's queued messages (optionally just one job's, or just some messages). Never throws. */
export async function dispatchQueued(opts: { orgId: string; jobId?: string; ids?: string[]; limit?: number }, deps?: Deps) {
  const admin = deps && "admin" in deps ? deps.admin : adminClient();
  const tally = { sent: 0, failed: 0, skipped: 0 };
  if (!admin) return tally;
  const sms = deps && "cfg" in deps ? deps.cfg : twilioConfig();
  const mail = deps && "email" in deps ? deps.email : emailConfig();
  let q = admin.from("messages").select(SELECT).eq("org_id", opts.orgId).eq("status", "queued").order("created_at").limit(opts.limit ?? 20);
  if (opts.jobId) q = q.eq("job_id", opts.jobId);
  if (opts.ids?.length) q = q.in("id", opts.ids);
  const { data, error } = await q;
  if (error || !data) return tally;

  const rsvpTexts = deps && "rsvpTexts" in deps ? !!deps.rsvpTexts : rsvpTextsApproved();
  // Text allowances (only counted once plan limits are switched on): a form with an event pass uses the pass's
  // texts, every other form the plan's monthly texts. Looked up once per form in this batch.
  const fixed = !!deps && "textsLeft" in deps;
  const left = new Map<string, number | null>();
  const keyOf = (m: Row) => (fixed ? "*" : m.jobs?.form_id ?? m.rsvps?.form_id ?? "");
  async function textsLeftFor(m: Row): Promise<number | null> {
    const k = keyOf(m);
    if (!left.has(k)) {
      left.set(k, fixed ? deps!.textsLeft ?? null
        : await admin!.rpc("texts_left_for", { p_org: opts.orgId, p_form: k || null }).then((r) => (r.error ? null : r.data ?? null)));
    }
    return left.get(k) ?? null;
  }
  for (const m of data as unknown as Row[]) {
    // Reminder and waitlist texts wait for daytime (8 AM to 9 PM, business time); the daily job sends them later.
    if (m.channel === "sms" && (m.kind === "rsvp_reminder" || m.kind === "rsvp_promoted") && quietHours(m.organizations?.timezone || "America/New_York", deps?.now)) continue;
    // Claim it: only one sender can move a message from queued to sending.
    const { data: claimed } = await admin.from("messages").update({ status: "sending", attempts: m.attempts + 1 })
      .eq("id", m.id).eq("status", "queued").select("id");
    if (!claimed?.length) continue;

    const textsLeft = m.channel === "sms" ? await textsLeftFor(m) : null;
    const out: Outcome = Date.now() - Date.parse(m.created_at) > MAX_AGE_MS
      ? { kind: "skip", reason: "It was more than a day old, so it wasn't sent." }
      : !m.to_address
        ? { kind: "skip", reason: m.channel === "email" ? "There's no email address." : "The customer has no mobile number." }
        : m.channel === "sms" && textsLeft !== null && textsLeft <= 0
          ? { kind: "skip", reason: "The texts included with your plan or event pass are used up. See the Billing page to send more." }
        : m.channel === "email" ? await deliverEmail(m, mail, deps?.fetchImpl, admin)
          : RSVP_KINDS.has(m.kind) ? await deliverRsvpSms(m, sms, deps?.fetchImpl, admin, rsvpTexts)
            : await deliverSms(m, sms, deps?.fetchImpl);

    if (out.kind === "skip") {
      tally.skipped++;
      await admin.from("messages").update({ status: "skipped", skip_reason: out.reason }).eq("id", m.id);
      continue;
    }
    if (out.kind === "sent") {
      tally.sent++;
      if (m.channel === "sms" && textsLeft !== null) left.set(keyOf(m), textsLeft - 1);
      await admin.from("messages").update({ status: "sent", provider_sid: out.providerId, body: out.body, subject: out.subject ?? null, sent_at: new Date().toISOString(), error_code: null, error_message: null }).eq("id", m.id);
      if (m.job_id && m.kind !== "team_alert") {
        await admin.from("job_events").insert({ org_id: m.org_id, job_id: m.job_id, type: "notification", body: (out.subject ?? out.body).slice(0, 2000), data: { message_id: m.id, channel: m.channel }, idempotency_key: `message:${m.id}` });
      }
      continue;
    }
    if (out.retry && m.attempts + 1 < MAX_ATTEMPTS) {
      await admin.from("messages").update({ status: "queued", body: out.body ?? null, error_code: out.code, error_message: out.message }).eq("id", m.id);
      continue;
    }
    tally.failed++;
    const reason = m.channel === "email" ? explainEmailError(out.code, out.message) : explainError(out.code, out.message);
    await admin.from("messages").update({ status: "failed", body: out.body ?? null, subject: out.subject ?? null, error_code: out.code.slice(0, 20), error_message: reason.slice(0, 500) }).eq("id", m.id);
    // The customer opted out with STOP: respect it everywhere.
    if (m.channel === "sms" && out.code === "21610") await optOut(admin, m.to_address!);
  }
  return tally;
}

async function deliverSms(m: Row, cfg: TwilioConfig | null | undefined, fetchImpl?: typeof fetch): Promise<Outcome> {
  if (!cfg) return { kind: "skip", reason: "Texting isn't connected to Twilio yet." };
  const body = m.body ?? renderSms(m.template ?? "", {
    name: m.customers?.name ?? null,
    order: m.jobs?.number ?? null,
    link: m.jobs ? `${siteBase()}/t/${m.jobs.tracking_token}` : null,
    business: m.organizations?.name ?? "",
    stage: m.workflow_stages?.name ?? null,
  });
  const r = await sendSms(cfg, m.to_address!, body, `${siteBase()}/api/twilio/status`, fetchImpl);
  return r.ok ? { kind: "sent", providerId: r.sid, body } : { kind: "error", code: r.code, message: r.message, retry: r.retry, body };
}

type RsvpCtx = { r: NonNullable<Row["rsvps"]>; form: FormModel; tz: string; manageUrl: string };
/** The guest's reply and the published RSVP form it belongs to, for RSVP emails and texts. */
async function rsvpContext(m: Row, admin: Admin): Promise<RsvpCtx | { skip: string }> {
  const r = m.rsvps;
  if (!r) return { skip: "The guest is no longer on the list." };
  if (m.kind === "rsvp_reminder" && (r.status === "no" || r.waitlisted)) return { skip: "The guest is no longer coming." };
  if (m.kind === "rsvp_promoted" && (r.status !== "yes" || r.waitlisted)) return { skip: "The guest is no longer coming." };
  const { data: fr } = await admin.from("forms").select("id, slug, published_config").eq("id", r.form_id).maybeSingle();
  const row = fr as { id: string; slug: string; published_config: Record<string, unknown> | null } | null;
  if (!row?.published_config) return { skip: "The RSVP form no longer exists." };
  return { r, form: formFromPublished(row.id, row.slug, row.published_config), tz: m.organizations?.timezone || "America/New_York", manageUrl: `${siteBase()}/r/${r.token}` };
}

async function deliverRsvpSms(m: Row, cfg: TwilioConfig | null | undefined, fetchImpl: typeof fetch | undefined, admin: Admin, approved: boolean): Promise<Outcome> {
  if (!approved) return { kind: "skip", reason: "Texts for RSVPs aren't switched on for QueuedToGo yet." };
  if (!cfg) return { kind: "skip", reason: "Texting isn't connected to Twilio yet." };
  if (!m.organizations) return { kind: "skip", reason: "The business no longer exists." };
  const c = await rsvpContext(m, admin);
  if ("skip" in c) return { kind: "skip", reason: c.skip };
  if (!c.r.sms_consent) return { kind: "skip", reason: "The guest stopped texts." };
  const body = rsvpSms({
    kind: m.kind as "rsvp_confirmation", business: m.organizations.name, event: c.form.title, when: shortWhen(c.form.eventDate, c.form.settings.rsvp), venue: c.form.venue,
    status: c.r.status, waitlisted: c.r.waitlisted, party: c.r.party_size, link: c.manageUrl,
  });
  const r = await sendSms(cfg, m.to_address!, body, `${siteBase()}/api/twilio/status`, fetchImpl);
  return r.ok ? { kind: "sent", providerId: r.sid, body } : { kind: "error", code: r.code, message: r.message, retry: r.retry, body };
}

async function deliverEmail(m: Row, cfg: EmailConfig | null | undefined, fetchImpl: typeof fetch | undefined, admin: Admin): Promise<Outcome> {
  if (!cfg) return { kind: "skip", reason: "Email isn't connected yet." };
  const org = m.organizations;
  const job = m.jobs;
  if (!org) return { kind: "skip", reason: "The business no longer exists." };
  let content: { subject: string; html: string; text: string };
  let stopUrl: string | null = null;
  if (m.kind === "team_alert") {
    if (!job) return { kind: "skip", reason: "The job no longer exists." };
    content = teamAlertEmail({
      business: org.name, orderNumber: job.number, customerName: m.customers?.name ?? null, summary: job.summary, formTitle: job.forms?.title ?? null,
      jobUrl: `${siteBase()}/w/${org.slug}/board/${job.id}`, settingsUrl: `${siteBase()}/w/${org.slug}/settings/messages#alerts`,
    });
  } else if (m.kind === "confirmation" || m.kind === "stage_update") {
    if (!job) return { kind: "skip", reason: "The job no longer exists." };
    const trackingUrl = `${siteBase()}/t/${job.tracking_token}`;
    stopUrl = `${trackingUrl}?stop=1`;
    const message = m.kind === "stage_update"
      ? renderSms(m.template ?? "", { name: m.customers?.name ?? null, order: job.number, link: trackingUrl, business: org.name, stage: m.workflow_stages?.name ?? null }, { optOut: false })
      : null;
    content = customerEmail({
      kind: m.kind, business: org.name, customerName: m.customers?.name ?? null, orderNumber: job.number, summary: job.summary,
      formTitle: job.forms?.title ?? null, stage: m.workflow_stages?.name ?? null, message, trackingUrl,
      stopUrl: m.kind === "stage_update" ? stopUrl : null, replyTo: org.reply_to_email,
    });
  } else if (m.kind === "rsvp_confirmation" || m.kind === "rsvp_reminder" || m.kind === "rsvp_promoted") {
    const c = await rsvpContext(m, admin);
    if ("skip" in c) return { kind: "skip", reason: c.skip };
    const { r, form, tz, manageUrl } = c;
    const s = form.settings.rsvp;
    const times = eventTimes(form.eventDate, s, tz);
    const field = form.fields.find((f) => f.type === "rsvp");
    content = rsvpEmail({
      kind: m.kind, business: org.name, guestName: r.name, eventTitle: form.title, when: whenText(form.eventDate, s), venue: form.venue,
      status: r.status, waitlisted: r.waitlisted, party: r.party_size, headline: rsvpHeadline(s, r.status, r.waitlisted),
      answer: field?.options[RSVP_KEYS.indexOf(r.status)]?.trim() || r.status,
      manageUrl, canChange: s.allowChange,
      googleUrl: times ? googleCalendarUrl({ uid: r.id, title: form.title, location: form.venue, description: `Your RSVP: ${manageUrl}`, url: manageUrl, times }) : null,
      icsUrl: times ? `${manageUrl}/calendar.ics` : null,
      replyTo: org.reply_to_email, accent: { bg: form.design.theme.accent, text: form.design.theme.accentText },
    });
  } else if (m.kind === "test") {
    content = testEmail({ business: org.name, notificationsUrl: `${siteBase()}/w/${org.slug}/settings/messages` });
  } else {
    return { kind: "skip", reason: "This kind of message isn't sent by email." };
  }
  const r = await sendEmail(cfg, {
    to: m.to_address!, subject: content.subject, html: content.html, text: content.text,
    unsubscribeUrl: m.kind === "stage_update" ? stopUrl : null, fromName: org.name,
    tags: { message_id: m.id, kind: m.kind.replace("_", "-") },
  }, fetchImpl);
  return r.ok
    ? { kind: "sent", providerId: r.id, body: content.text.slice(0, 1600), subject: content.subject.slice(0, 200) }
    : { kind: "error", code: r.code, message: r.message, retry: r.retry, body: content.text.slice(0, 1600), subject: content.subject.slice(0, 200) };
}

/** STOP: this number gets no more texts from any business on QueuedToGo (it's one shared sender). */
export async function optOut(admin: Admin, phone: string) {
  await admin.from("customers").update({ consent_updates: false }).eq("phone", phone).eq("consent_updates", true);
  await admin.from("rsvps").update({ sms_consent: false }).eq("phone", phone).eq("sms_consent", true);
}
/** START: customers with this number who had agreed before get updates again. */
export async function optBackIn(admin: Admin, phone: string) {
  await admin.from("customers").update({ consent_updates: true }).eq("phone", phone).eq("consent_updates", false).not("consent_at", "is", null);
  await admin.from("rsvps").update({ sms_consent: true }).eq("phone", phone).eq("sms_consent", false).not("sms_consent_at", "is", null);
}
