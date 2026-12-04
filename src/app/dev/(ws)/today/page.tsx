import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Today } from "@/components/today/Today";
import { todayIn } from "@/lib/board";
import { buildToday, greeting } from "@/lib/today";
import { harnessEnabled } from "@/app/dev/sample";
import { boardJobs, store } from "../board/store";

/** Development harness: the Today home with the sample board. ?first=1 shows a brand-new business; ?plan=none a business without a plan. */
export default async function DevTodayPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await connection();
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  const now = new Date(), today = todayIn("America/New_York", now);
  const plus = (d: number) => new Date(Date.parse(today + "T12:00:00Z") + d * 86400000).toISOString().slice(0, 10);
  const ago = (min: number) => new Date(now.getTime() - min * 60000).toISOString();
  const F = "00000000-0000-4000-8d00-000000000001";
  const forms = sp.first ? [] : [
    { id: F, title: "Food Fest", status: "live", eventDate: plus(3), mode: "order" as const, venue: "Pier 3, Harbourfront" },
    { id: "f-wed", title: "Amara & Daniel's Wedding", status: "live", eventDate: plus(12), mode: "rsvp" as const, venue: "The Grand Hall" },
    { id: "f-maya", title: "Maya Turns 30", status: "draft", eventDate: plus(26), mode: "rsvp" as const, venue: "Rooftop at The Lark" },
  ];
  const s = store();
  const view = buildToday({
    stages: s.stages, jobs: sp.first ? [] : boardJobs(), members: s.members, forms,
    submissions: sp.first ? [] : [
      { id: "s1", createdAt: ago(4), formId: F, formTitle: "Food Fest", name: "Lena Ortiz", jobNumber: 1001 },
      { id: "s2", createdAt: ago(52), formId: "f-wed", formTitle: "Amara & Daniel's Wedding", name: "Ava Stone", jobNumber: null },
      { id: "s3", createdAt: ago(190), formId: F, formTitle: "Food Fest", name: "Sam Lee", jobNumber: 1002 },
      { id: "s4", createdAt: ago(60 * 27), formId: "f-wed", formTitle: "Amara & Daniel's Wedding", name: "Cy Park", jobNumber: null },
      { id: "s5", createdAt: ago(60 * 75), formId: F, formTitle: "Food Fest", name: "Ada Byron", jobNumber: 1003 },
    ],
    rsvps: sp.first ? [] : [
      { formId: "f-wed", status: "yes", partySize: 3, waitlisted: false, checkedIn: false },
      { formId: "f-wed", status: "yes", partySize: 1, waitlisted: false, checkedIn: false },
      { formId: "f-wed", status: "maybe", partySize: 2, waitlisted: false, checkedIn: false },
      { formId: "f-wed", status: "no", partySize: 1, waitlisted: false, checkedIn: false },
    ],
    today, now: now.toISOString(), plan: sp.plan ?? "pro", failedMessages: sp.first ? 0 : 1, base: "/w/threadtogo",
  });
  return <Today view={view} base="/w/threadtogo" hello={`${greeting("America/New_York", now)}, David`} dateLine={`${now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/New_York" })} · ThreadToGo`} now={now.toISOString()} />;
}
