import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/AppShell";

/** Development harness: workspace screens inside the real app frame, with a sample business and person. */
export default async function DevWorkspaceLayout({ children }: { children: React.ReactNode }) {
  const collapsed = (await cookies()).get("qtg_side")?.value === "min";
  return (
    <AppShell
      orgSlug="threadtogo"
      orgs={[{ slug: "threadtogo", name: "ThreadToGo" }, { slug: "second", name: "Golden Hour Events" }]}
      user={{ email: "david.oladipupo@example.com", name: "David Oladipupo", picture: null }}
      collapsed={collapsed}
    >
      {children}
    </AppShell>
  );
}
