import { redirect } from "next/navigation";

/** Tracking links now live under Submissions. */
export default async function TrackingMoved({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  redirect(`/w/${orgSlug}/submissions/tracking`);
}
