import { redirect } from "next/navigation";

/** Notifications now live in Settings → Messages; older links and emails still land in the right place. */
export default async function NotificationsMoved({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  redirect(`/w/${orgSlug}/settings/messages`);
}
