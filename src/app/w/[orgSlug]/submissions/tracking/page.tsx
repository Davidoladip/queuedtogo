import type { Metadata } from "next";
import { SubTabs, submissionTabs } from "@/components/shell/SubTabs";
import Link from "next/link";
import { Link2 } from "lucide-react";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Tracking links" };

export default async function TrackingPage({ params }: { params: Promise<{ orgSlug: string }> }) {
  const { orgSlug } = await params;
  const { org } = await requireWorkspace(orgSlug);
  const supabase = await createClient();
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, number, title, tracking_token, workflow_stages(name)")
    .eq("org_id", org.id)
    .order("number", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);

  return (
    <>
      <div className="view-head">
        <div>
          <h1>Submissions</h1>
          <p>Each order has a private tracking link for its customer. It shows the order&apos;s stage, never internal notes or staff names.</p>
        </div>
      </div>
      <SubTabs label="Submission views" tabs={submissionTabs(org.slug)} current={`/w/${org.slug}/submissions/tracking`} />
      {jobs.length ? (
        <div className="tablewrap">
          <table className="list">
            <thead><tr><th>Order</th><th>Job</th><th>Stage</th><th>Customer link</th></tr></thead>
            <tbody>
              {jobs.map((j) => (
                <tr key={j.id}>
                  <td><span className="stub">QTG-{j.number}</span></td>
                  <td>{j.title}</td>
                  <td>{j.workflow_stages?.name}</td>
                  <td><Link href={`/t/${j.tracking_token}`}>Open tracking page</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel empty">
          <Link2 className="empty-art" aria-hidden="true" strokeWidth={1.25} />
          <b>No tracking links yet</b>
          <p>Each new order gets a private link its customer can open to see how it&apos;s going.</p>
        </div>
      )}
    </>
  );
}
