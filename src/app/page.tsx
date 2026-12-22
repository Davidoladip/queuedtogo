import Link from "next/link";
import { redirect } from "next/navigation";
import { getMyWorkspaces, getUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { Notice } from "@/components/ui/Notice";
import { Landing } from "@/components/home/Landing";
import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { homepageStructuredData } from "@/lib/structured-data";

export const metadata: Metadata = {
  title: { absolute: "QueuedToGo: live orders, event ticketing and digital invitations in one platform" },
  description: "The event operations platform: take live and QR-code orders, sell tickets and send digital invitations with RSVPs, then run production, check-in and customer updates from one place. No credit card required to build.",
  alternates: { canonical: "/" },
};

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await getUser();
  if (user) {
    const workspaces = await getMyWorkspaces();
    if (!workspaces.length) redirect("/onboarding");
    if (workspaces.length === 1 && !sp.left && !sp.deleted && !sp.password) redirect(`/w/${workspaces[0].slug}`);
    return (
      <AuthShell>
          {sp.password && <Notice tone="success">Your password is updated.</Notice>}
          {sp.left && <Notice tone="success">You left the business.</Notice>}
          {sp.deleted && <Notice tone="success">The business was deleted.</Notice>}
          <h1>Choose a business</h1>
          <div className="stack" style={{ gap: 8 }}>
            {workspaces.map((w) => (
              <Link key={w.id} href={`/w/${w.slug}`} className="btn" style={{ justifyContent: "space-between" }}>
                <span>{w.name}</span>
                <span className="pill plain">{w.role}</span>
              </Link>
            ))}
          </div>
          <Link href="/onboarding" className="btn ghost">+ Create another business</Link>
      </AuthShell>
    );
  }

  return (
    <>
      <JsonLd data={homepageStructuredData()} />
      <Landing />
    </>
  );
}
