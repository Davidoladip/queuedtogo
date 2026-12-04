import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { loadBoard } from "./board-data";
import { todayIn } from "./board";
import { buildToday, type TodayForm, type TodayRsvp, type TodaySubmission } from "./today";

type Db = Awaited<ReturnType<typeof createClient>>;

/** Loads the real rows the Today page summarises, as the signed-in member (row level security applies). */
export async function loadToday(db: Db, org: { id: string; slug: string; timezone: string }) {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 86400000).toISOString();
  const [board, { data: forms, error: fErr }, { data: subs, error: sErr }, { data: rsvps }, { data: ov }, { count: failed }] = await Promise.all([
    loadBoard(db, org.id),
    db.from("forms").select("id, title, status, event_date, venue, settings").eq("org_id", org.id).order("event_date", { ascending: true, nullsFirst: false }).limit(200),
    db.from("form_submissions").select("id, created_at, form_id, forms(title), customers(name), jobs(number)").eq("org_id", org.id).order("created_at", { ascending: false }).limit(60),
    db.from("rsvps").select("form_id, status, party_size, waitlisted, checked_in_at").eq("org_id", org.id).limit(10000),
    db.rpc("billing_overview", { p_org: org.id }),
    db.from("messages").select("id", { count: "exact", head: true }).eq("org_id", org.id).in("status", ["failed", "undelivered"]).gte("created_at", weekAgo),
  ]);
  if (fErr) throw new Error(fErr.message);
  if (sErr) throw new Error(sErr.message);
  const one = <T,>(v: T | T[] | null | undefined): T | null => (Array.isArray(v) ? v[0] ?? null : v ?? null);
  const tForms: TodayForm[] = (forms ?? []).map((f) => ({
    id: f.id, title: f.title, status: f.status, eventDate: f.event_date, venue: f.venue,
    mode: (f.settings as { mode?: string } | null)?.mode === "rsvp" ? "rsvp" : "order",
  }));
  const tSubs: TodaySubmission[] = (subs ?? []).map((s) => ({
    id: s.id, createdAt: s.created_at, formId: s.form_id, formTitle: one(s.forms)?.title ?? null, name: one(s.customers)?.name ?? null, jobNumber: one(s.jobs)?.number ?? null,
  }));
  const tRsvps: TodayRsvp[] = (rsvps ?? []).map((r) => ({ formId: r.form_id, status: r.status, partySize: r.party_size ?? 1, waitlisted: !!r.waitlisted, checkedIn: !!r.checked_in_at }));
  const plan = String((ov as { plan?: string } | null)?.plan ?? "none");
  return buildToday({
    stages: board.stages, jobs: board.jobs, members: board.members, forms: tForms, submissions: tSubs, rsvps: tRsvps,
    today: todayIn(org.timezone, now), now: now.toISOString(), plan, failedMessages: failed ?? 0, base: `/w/${org.slug}`,
  });
}
