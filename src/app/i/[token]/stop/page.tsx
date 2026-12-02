import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { adminClient } from "@/lib/supabase/admin";
import { INVITE_TOKEN } from "@/lib/invitations";
import { StopButton } from "./StopButton";

export const metadata: Metadata = { title: "Stop invitation emails", robots: { index: false, follow: false } };

/** From the link in an invitation email: stop emails about this one event. Nothing changes until they press the button. */
export default async function StopInvitationEmails({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!INVITE_TOKEN.test(token)) notFound();
  const admin = adminClient();
  if (!admin) notFound();
  const { data } = await admin.from("invitations").select("email_opt_out, forms(title), organizations(name)").eq("token", token).maybeSingle();
  if (!data) notFound();
  const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] ?? null : v);
  const event = one(data.forms as { title: string } | { title: string }[] | null)?.title ?? "this event";
  const biz = one(data.organizations as { name: string } | { name: string }[] | null)?.name ?? "the host";
  return (
    <main className="page wrap narrow" style={{ maxWidth: 560, paddingTop: 48 }}>
      <h1>Stop emails about {event}?</h1>
      <p className="muted">{biz} won&apos;t be able to email you invitations or reminders for this event through QueuedToGo. Your invitation link still works if you want to reply.</p>
      <StopButton token={token} done={data.email_opt_out} />
    </main>
  );
}
