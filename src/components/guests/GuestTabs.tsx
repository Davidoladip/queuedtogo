import "./guests.css";
import Link from "next/link";

/** Switches between an event's replies and its personal invitations. */
export function GuestTabs({ orgSlug, formId, active }: { orgSlug: string; formId: string; active: "replies" | "invitations" }) {
  const base = `/w/${orgSlug}/guests`;
  return (
    <nav className="gt-tabs" aria-label="Guests">
      <Link href={`${base}?form=${formId}`} aria-current={active === "replies" ? "page" : undefined}>Replies</Link>
      <Link href={`${base}/invitations?form=${formId}`} aria-current={active === "invitations" ? "page" : undefined}>Invitations</Link>
    </nav>
  );
}
