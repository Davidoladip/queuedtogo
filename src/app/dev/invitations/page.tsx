import { notFound } from "next/navigation";
import { InvitationsPanel } from "@/components/guests/InvitationsPanel";
import { GuestTabs } from "@/components/guests/GuestTabs";
import type { Invitation } from "@/lib/invitations";
import { harnessEnabled } from "../sample";

/** Development harness: the Invitations page with sample guests (buttons that save need a real account). */
export default async function DevInvitations({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  if (!harnessEnabled()) notFound();
  const sp = await searchParams;
  // Fixed times in the past (more than 12 hours ago), so reminders are allowed.
  const ago = (h: number) => new Date(Date.parse("2026-11-28T12:00:00Z") - h * 3600_000).toISOString();
  const t = (n: number) => String(n).repeat(64).slice(0, 64);
  const invitations: Invitation[] = [
    { id: "00000000-0000-4000-8000-000000000001", name: "Ada and James Okafor", email: "ada@example.com", party_max: 2, token: t(1), sent_at: ago(30), last_sent_at: ago(30), send_count: 1, opened_at: ago(20), email_opt_out: false, rsvp: { status: "yes", party_size: 2, waitlisted: false } },
    { id: "00000000-0000-4000-8000-000000000002", name: "Aunt Bisi", email: "bisi@example.com", party_max: 1, token: t(2), sent_at: ago(30), last_sent_at: ago(30), send_count: 1, opened_at: ago(10), email_opt_out: false, rsvp: null },
    { id: "00000000-0000-4000-8000-000000000003", name: "Tunde Bakare", email: null, party_max: 3, token: t(3), sent_at: null, last_sent_at: null, send_count: 0, opened_at: null, email_opt_out: false, rsvp: null },
    { id: "00000000-0000-4000-8000-000000000004", name: "Kemi Adeyemi", email: "kemi@example.com", party_max: 1, token: t(4), sent_at: null, last_sent_at: null, send_count: 0, opened_at: null, email_opt_out: false, rsvp: null },
    { id: "00000000-0000-4000-8000-000000000005", name: "The Johnsons", email: "j@example.com", party_max: 4, token: t(5), sent_at: ago(50), last_sent_at: ago(50), send_count: 1, opened_at: null, email_opt_out: false, rsvp: { status: "no", party_size: 0, waitlisted: false } },
  ];
  return (
    <main className="page wrap">
      <div className="view-head"><div><h1>Invitations</h1><p>Dr. Funmi&apos;s Golden Experience</p></div></div>
      <GuestTabs orgSlug="demo" formId="00000000-0000-4000-8000-0000000000f0" active="invitations" />
      <InvitationsPanel orgSlug="demo" formId="00000000-0000-4000-8000-0000000000f0" linkBase="https://queuedtogo.com/f/demo/golden?i="
        invitations={sp.empty === "1" ? [] : invitations} canManage={sp.member !== "1"} live inviteOnly={sp.only === "1"} inviteOnlyDraft={false}
        emailOn={sp.email !== "off"} builderHref="/dev/builder" notificationsHref="/dev/shell" />
    </main>
  );
}
