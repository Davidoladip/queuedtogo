import type { Metadata } from "next";
import { getMyWorkspaces, requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/AppShell";
import { TermsPrompt } from "@/components/legal/TermsPrompt";
import { hasAcceptedTerms } from "@/server/terms";
import { avatarUrl } from "@/lib/avatar";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function WorkspaceLayout({ children, params }: { children: React.ReactNode; params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const { user, org } = await requireWorkspace(orgSlug);
  const workspaces = await getMyWorkspaces();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("full_name, avatar_path").eq("id", user.id).maybeSingle();
  const termsOk = await hasAcceptedTerms(user.id);

  const collapsed = (await cookies()).get("qtg_side")?.value === "min";

  return (
    <AppShell
      orgSlug={org.slug}
      orgs={workspaces.map((w) => ({ slug: w.slug, name: w.name }))}
      user={{ email: user.email, name: profile?.full_name ?? null, picture: avatarUrl(profile?.avatar_path) }}
      collapsed={collapsed}
      banner={!termsOk ? <TermsPrompt /> : null}
    >
      {children}
    </AppShell>
  );
}
