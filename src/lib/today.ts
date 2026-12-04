/**
 * The Today page's view: what needs attention, what's coming up, and what just happened.
 * Pure: the page loads real rows and passes them in; nothing here invents data.
 */
import { dueState, sortJobs, type BoardJob, type BoardMember, type BoardStage } from "./board";

export type TodayForm = { id: string; title: string; status: string; eventDate: string | null; mode: "order" | "rsvp"; venue: string | null };
export type TodaySubmission = { id: string; createdAt: string; formId: string | null; formTitle: string | null; name: string | null; jobNumber: number | null };
export type TodayRsvp = { formId: string; status: string; partySize: number; waitlisted: boolean; checkedIn: boolean };
export type Attention = { key: string; tone: "bad" | "attn" | "info"; title: string; detail: string; href: string; action: string };

export type TodayInput = {
  stages: BoardStage[]; jobs: BoardJob[]; members: BoardMember[]; forms: TodayForm[]; submissions: TodaySubmission[]; rsvps: TodayRsvp[];
  today: string; /** ISO time now. */ now: string; plan: string; failedMessages: number;
  base: string; /** "/w/acme" */
};

export type TodayView = {
  attention: Attention[];
  metrics: { open: number; dueToday: number; overdue: number; newThisWeek: number; coming: number | null };
  pipeline: { id: string; name: string; color: string; count: number }[];
  overdue: (BoardJob & { assignee: string | null })[];
  dueToday: (BoardJob & { assignee: string | null })[];
  upcoming: (TodayForm & { daysAway: number; orders: number; coming: number; replies: number })[];
  recent: TodaySubmission[];
  firstRun: { hasForm: boolean; hasLive: boolean; hasPlan: boolean; hasSubmission: boolean };
};

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

export function buildToday(i: TodayInput): TodayView {
  const stage = new Map(i.stages.map((s) => [s.id, s]));
  const name = new Map(i.members.map((m) => [m.id, m.name]));
  const open = i.jobs.filter((j) => !j.completedAt && !stage.get(j.stageId)?.isFinal);
  const withWho = (j: BoardJob) => ({ ...j, assignee: j.assigneeId ? name.get(j.assigneeId) ?? null : null });
  const overdue = sortJobs(open.filter((j) => dueState(j, stage.get(j.stageId), i.today) === "overdue")).map(withWho);
  const dueToday = sortJobs(open.filter((j) => dueState(j, stage.get(j.stageId), i.today) === "today")).map(withWho);
  const unassigned = open.filter((j) => !j.assigneeId).length;
  const weekAgo = Date.parse(i.now) - 7 * 86400000;
  const newThisWeek = i.submissions.filter((s) => Date.parse(s.createdAt) >= weekAgo).length;

  const ordersByForm = new Map<string, number>(), rsvpByForm = new Map<string, { coming: number; replies: number }>();
  for (const j of i.jobs) if (j.formId) ordersByForm.set(j.formId, (ordersByForm.get(j.formId) ?? 0) + 1);
  for (const r of i.rsvps) {
    const e = rsvpByForm.get(r.formId) ?? { coming: 0, replies: 0 };
    e.replies++; if (r.status === "yes" && !r.waitlisted) e.coming += Math.max(1, r.partySize);
    rsvpByForm.set(r.formId, e);
  }
  const upcoming = i.forms
    .filter((f) => f.eventDate && f.eventDate >= i.today && f.status !== "closed")
    .sort((a, b) => a.eventDate!.localeCompare(b.eventDate!))
    .slice(0, 4)
    .map((f) => ({ ...f, daysAway: daysBetween(i.today, f.eventDate!), orders: ordersByForm.get(f.id) ?? 0, ...(rsvpByForm.get(f.id) ?? { coming: 0, replies: 0 }) }));
  const rsvpUpcoming = upcoming.filter((f) => f.mode === "rsvp");
  const coming = rsvpUpcoming.length ? rsvpUpcoming.reduce((n, f) => n + f.coming, 0) : null;

  const attention: Attention[] = [];
  const hasPlan = i.plan !== "none";
  if (!hasPlan && i.forms.length) attention.push({ key: "plan", tone: "attn", title: "Choose a plan to publish", detail: "Your forms are saved as drafts. Guests can open them once you have a plan or an event pass.", href: `${i.base}/billing`, action: "See plans" });
  if (overdue.length) attention.push({ key: "overdue", tone: "bad", title: `${plural(overdue.length, "job")} past due`, detail: overdue.slice(0, 3).map((j) => j.customerName || `QTG-${j.number}`).join(", ") + (overdue.length > 3 ? ` and ${overdue.length - 3} more` : ""), href: `${i.base}/board`, action: "Open board" });
  if (dueToday.length) attention.push({ key: "today", tone: "attn", title: `${plural(dueToday.length, "job")} due today`, detail: dueToday.slice(0, 3).map((j) => j.customerName || `QTG-${j.number}`).join(", ") + (dueToday.length > 3 ? ` and ${dueToday.length - 3} more` : ""), href: `${i.base}/board`, action: "Open board" });
  if (unassigned) attention.push({ key: "unassigned", tone: "info", title: `${plural(unassigned, "open job")} with nobody on ${unassigned === 1 ? "it" : "them"}`, detail: "Assign them so your team knows who's making what.", href: `${i.base}/board`, action: "Assign" });
  if (i.failedMessages) attention.push({ key: "messages", tone: "bad", title: `${plural(i.failedMessages, "customer update")} didn't send this week`, detail: "The message log says why for each one.", href: `${i.base}/settings/messages`, action: "See log" });

  return {
    attention,
    metrics: { open: open.length, dueToday: dueToday.length, overdue: overdue.length, newThisWeek, coming },
    pipeline: i.stages.filter((s) => !s.isFinal).map((s) => ({ id: s.id, name: s.name, color: s.color, count: open.filter((j) => j.stageId === s.id).length })),
    overdue: overdue.slice(0, 5), dueToday: dueToday.slice(0, 5),
    upcoming,
    recent: i.submissions.slice(0, 6),
    firstRun: { hasForm: i.forms.length > 0, hasLive: i.forms.some((f) => f.status === "live"), hasPlan, hasSubmission: i.submissions.length > 0 },
  };
}

/** "Good morning" etc. in the business's time zone. */
export function greeting(timeZone: string, now = new Date()): string {
  const h = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone }).format(now)) % 24;
  return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** "2 hours ago", "yesterday", "Mar 3". */
export function ago(iso: string, now: string): string {
  const s = Math.max(0, (Date.parse(now) - Date.parse(iso)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return plural(Math.floor(s / 3600), "hour") + " ago";
  if (s < 172800) return "yesterday";
  if (s < 7 * 86400) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
