import { Illo } from "@/components/art/Illo";
import { Masthead } from "@/components/ui/Masthead";
import { DayBars, countByDay, daysAgoIso } from "@/components/ui/DayBars";
import type { Metadata } from "next";
import { SubTabs, submissionTabs } from "@/components/shell/SubTabs";
import Link from "next/link";
import { QuickPrint } from "@/components/event/QuickPrint";
import { requireWorkspace } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { storedSummary, type Answer } from "@/lib/submission";

/** The summary for a submission row, from its saved answers in the form's question order. */
function orderSummary(s: { answers: unknown; forms: { form_fields?: { id: string; position: number }[] | null } | null }): string {
  return storedSummary((s.answers ?? {}) as Record<string, Answer>, s.forms?.form_fields ?? []);
}

export const metadata: Metadata = { title: "Submissions" };

export default async function SubmissionsPage({ params, searchParams }: {
  params: Promise<{ orgSlug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { orgSlug } = await params;
  const sp = await searchParams;
  const { org } = await requireWorkspace(orgSlug);
  const supabase = await createClient();
  let q = supabase
    .from("form_submissions")
    .select("id, created_at, consent, form_id, answers, forms(title, form_fields(id, position)), customers(name, email, phone), jobs(id, number, summary)")
    .eq("org_id", org.id)
    .order("created_at", { ascending: false })
    .limit(100);
  if (sp.form && /^[0-9a-f-]{36}$/.test(sp.form)) q = q.eq("form_id", sp.form);
  const since = daysAgoIso(15);
  let recentQ = supabase.from("form_submissions").select("created_at").eq("org_id", org.id).gte("created_at", since).limit(5000);
  if (sp.form && /^[0-9a-f-]{36}$/.test(sp.form)) recentQ = recentQ.eq("form_id", sp.form);
  const [{ data: subs, error }, { data: forms }, { data: recent }] = await Promise.all([
    q,
    supabase.from("forms").select("id, title").eq("org_id", org.id).order("title"),
    recentQ,
  ]);
  const days = countByDay((recent ?? []).map((r) => r.created_at), org.timezone, 14);
  const fortnight = days.reduce((n, d) => n + d.count, 0);
  if (error) throw new Error(error.message);
  const when = (d: string) => new Date(d).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: org.timezone });

  return (
    <>
      <Masthead sec="submissions" art="ribbons" title={<>Every <em>order</em> and reply</>}
        lede="Newest first. Open one to see every answer, its tracking link and its job.">
        <div className="sub-sum">
          <span className="fig"><b>{days[days.length - 1]!.count}</b>today</span>
          <span className="fig"><b>{fortnight}</b>in 14 days</span>
          <DayBars days={days} label="Submissions per day, last 14 days" />
        </div>
      </Masthead>
      <div className="toolbar sub-tools"><form className="sub-filter">
            <label htmlFor="sub-form" className="sr-only">Form</label>
            <select id="sub-form" name="form" defaultValue={sp.form ?? ""}>
              <option value="">All forms</option>
              {(forms ?? []).map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
            </select>
            <button className="btn small" type="submit">Show</button>
          </form></div>
      <SubTabs label="Submission views" tabs={submissionTabs(org.slug)} current={`/w/${org.slug}/submissions`} />
      {subs.length ? (
        <div className="tablewrap">
          <table className="list">
            <thead><tr><th>Order</th><th>Submitted</th><th>Customer</th><th>Form</th><th>Summary</th><th><span className="sr-only">Print</span></th></tr></thead>
            <tbody>
              {subs.map((s) => {
                const job = Array.isArray(s.jobs) ? s.jobs[0] : s.jobs;
                const c = s.customers;
                return (
                  <tr key={s.id}>
                    <td><Link href={`/w/${org.slug}/submissions/${s.id}`} className={job ? "stub" : "btn small"} aria-label={job ? `Order QTG-${job.number}` : "View submission"}>{job ? `QTG-${job.number}` : "View"}</Link></td>
                    <td className="muted">{when(s.created_at)}</td>
                    <td><b style={{ fontWeight: 500 }}>{c?.name ?? c?.email ?? c?.phone ?? "—"}</b>{c?.phone && c?.name ? <div className="muted" style={{ fontSize: 12.5 }}>{c.phone}</div> : null}</td>
                    <td>{s.forms?.title}</td>
                    <td className="muted" style={{ maxWidth: 360 }}>{orderSummary(s) || job?.summary || "—"}</td>
                    <td className="sub-print">{job && <QuickPrint href={`/w/${org.slug}/event/print?kind=tickets&ids=${job.id}`} title={`Print QTG-${job.number} on a 4×6 label`} />}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel empty">
          <Illo kind="inbox" />
          <b>No submissions yet</b>
          <p>Orders and replies appear here the moment someone sends one of your live forms.</p>
          <Link href={`/w/${org.slug}/forms`} className="btn">Go to your forms</Link>
        </div>
      )}
    </>
  );
}
