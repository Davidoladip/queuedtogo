import { describe, expect, it } from "vitest";
import { ago, buildToday, greeting, type TodayInput } from "./today";
import type { BoardJob, BoardStage } from "./board";

const stages: BoardStage[] = [
  { id: "new", name: "New order", color: "#7B8194", position: 0, isFinal: false, notify: false },
  { id: "make", name: "In production", color: "#3346D3", position: 1, isFinal: false, notify: false },
  { id: "done", name: "Completed", color: "#1D8657", position: 2, isFinal: true, notify: false },
];
const job = (p: Partial<BoardJob>): BoardJob => ({ id: "j" + (p.number ?? 1), number: 1, title: "Order", summary: null, stageId: "new", dueDate: null, priority: 0, assigneeId: null, customerName: "Lena", channel: null, consent: false, formId: "f1", formTitle: "Food Fest", completedAt: null, createdAt: "2026-12-01T10:00:00Z", ...p });
const base = (p: Partial<TodayInput> = {}): TodayInput => ({
  stages, members: [{ id: "u1", name: "Finn Member" }], forms: [{ id: "f1", title: "Food Fest", status: "live", eventDate: "2026-12-06", mode: "order", venue: null }],
  jobs: [], submissions: [], rsvps: [], today: "2026-12-03", now: "2026-12-03T20:00:00Z", plan: "pro", failedMessages: 0, base: "/w/acme", ...p,
});

describe("Today", () => {
  it("counts open, due today and overdue jobs from the real board, ignoring finished ones", () => {
    const v = buildToday(base({ jobs: [
      job({ number: 1, dueDate: "2026-12-02", customerName: "Sam" }),
      job({ number: 2, dueDate: "2026-12-03", assigneeId: "u1", stageId: "make" }),
      job({ number: 3 }),
      job({ number: 4, stageId: "done", dueDate: "2026-11-01" }),
    ] }));
    expect(v.metrics).toMatchObject({ open: 3, dueToday: 1, overdue: 1 });
    expect(v.overdue.map((j) => j.number)).toEqual([1]);
    expect(v.dueToday[0]).toMatchObject({ number: 2, assignee: "Finn Member" });
    expect(v.pipeline).toEqual([{ id: "new", name: "New order", color: "#7B8194", count: 2 }, { id: "make", name: "In production", color: "#3346D3", count: 1 }]);
    expect(v.attention.map((a) => a.key)).toEqual(["overdue", "today", "unassigned"]);
    expect(v.attention[0].detail).toBe("Sam");
  });
  it("is calm when nothing needs attention", () => {
    expect(buildToday(base()).attention).toEqual([]);
  });
  it("asks for a plan only when there's something to publish, and flags messages that failed", () => {
    expect(buildToday(base({ plan: "none" })).attention[0]).toMatchObject({ key: "plan", href: "/w/acme/billing" });
    expect(buildToday(base({ plan: "none", forms: [] })).attention).toEqual([]);
    expect(buildToday(base({ failedMessages: 2 })).attention[0]).toMatchObject({ key: "messages", title: "2 customer updates didn't send this week" });
  });
  it("lists upcoming dated events with their real counts, soonest first", () => {
    const v = buildToday(base({
      forms: [
        { id: "w", title: "Wedding", status: "live", eventDate: "2026-12-20", mode: "rsvp", venue: "Hall" },
        { id: "f1", title: "Food Fest", status: "live", eventDate: "2026-12-06", mode: "order", venue: null },
        { id: "old", title: "Past", status: "live", eventDate: "2026-11-01", mode: "order", venue: null },
        { id: "shut", title: "Closed", status: "closed", eventDate: "2026-12-10", mode: "order", venue: null },
      ],
      jobs: [job({ number: 1 }), job({ number: 2 })],
      rsvps: [
        { formId: "w", status: "yes", partySize: 3, waitlisted: false, checkedIn: false },
        { formId: "w", status: "yes", partySize: 2, waitlisted: true, checkedIn: false },
        { formId: "w", status: "no", partySize: 1, waitlisted: false, checkedIn: false },
      ],
    }));
    expect(v.upcoming.map((f) => [f.id, f.daysAway])).toEqual([["f1", 3], ["w", 17]]);
    expect(v.upcoming[0].orders).toBe(2);
    expect(v.upcoming[1]).toMatchObject({ coming: 3, replies: 3 });
    expect(v.metrics.coming).toBe(3);
    expect(buildToday(base()).metrics.coming).toBeNull();
  });
  it("counts new submissions from the last 7 days and knows a brand-new business", () => {
    const v = buildToday(base({ submissions: [
      { id: "a", createdAt: "2026-12-03T19:00:00Z", formId: "f1", formTitle: "Food Fest", name: "A", jobNumber: 1 },
      { id: "b", createdAt: "2026-11-20T19:00:00Z", formId: "f1", formTitle: "Food Fest", name: "B", jobNumber: 2 },
    ] }));
    expect(v.metrics.newThisWeek).toBe(1);
    expect(buildToday(base({ forms: [] })).firstRun).toEqual({ hasForm: false, hasLive: false, hasPlan: true, hasSubmission: false });
  });
  it("greets by the business's local time and says how long ago", () => {
    expect(greeting("America/New_York", new Date("2026-12-03T14:00:00Z"))).toBe("Good morning");
    expect(greeting("America/New_York", new Date("2026-12-03T23:00:00Z"))).toBe("Good evening");
    expect(ago("2026-12-03T19:58:00Z", "2026-12-03T20:00:00Z")).toBe("2 min ago");
    expect(ago("2026-12-02T12:00:00Z", "2026-12-03T20:00:00Z")).toBe("yesterday");
  });
});

import { activeKey } from "@/components/shell/nav";
describe("sidebar sections", () => {
  it("knows which section a page belongs to, including moved ones", () => {
    expect(activeKey("/w/acme", "acme")).toBe("today");
    expect(activeKey("/w/acme/board/123", "acme")).toBe("board");
    expect(activeKey("/w/acme/settings/messages", "acme")).toBe("settings");
    expect(activeKey("/w/acme/notifications", "acme")).toBe("settings");
    expect(activeKey("/w/acme/tracking", "acme")).toBe("submissions");
    expect(activeKey("/w/acme/submissions/tracking", "acme")).toBe("submissions");
    expect(activeKey("/w/other/board", "acme")).toBeNull();
  });
});
