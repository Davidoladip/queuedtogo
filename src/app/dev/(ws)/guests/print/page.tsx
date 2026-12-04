import { connection } from "next/server";
import { notFound } from "next/navigation";
import { harnessEnabled } from "@/app/dev/sample";
import { sampleGuests } from "@/app/dev/rsvp/sample";
import { GuestSheet } from "@/components/guests/GuestSheet";

export default async function DevGuestPrint() {
  await connection();
  if (!harnessEnabled()) notFound();
  return <div><GuestSheet title="Harbourfront Launch Party" eventDate="2026-11-07" business="Demo Business" guests={sampleGuests()} /></div>;
}
