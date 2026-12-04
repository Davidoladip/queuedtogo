import type { Metadata } from "next";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { loadToday } from "@/lib/today-data";
import { greeting } from "@/lib/today";
import { Today } from "@/components/today/Today";

export const metadata: Metadata = { title: "Today" };

export default async function WorkspaceHome({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const { user, org } = await requireWorkspace(orgSlug);
  const supabase = await createClient();
  const [view, { data: profile }] = await Promise.all([
    loadToday(supabase, org),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
  ]);
  const now = new Date();
  const first = profile?.full_name?.trim().split(/\s+/)[0];
  const dateLine = `${now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: org.timezone })} · ${org.name}`;
  return <Today view={view} base={`/w/${org.slug}`} hello={`${greeting(org.timezone, now)}${first ? `, ${first}` : ""}`} dateLine={dateLine} now={now.toISOString()} />;
}
