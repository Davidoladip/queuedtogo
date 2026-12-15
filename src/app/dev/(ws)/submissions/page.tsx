import { connection } from "next/server";
import { notFound } from "next/navigation";
import { Masthead } from "@/components/ui/Masthead";
import { DayBars, countByDay } from "@/components/ui/DayBars";
import { harnessEnabled } from "@/app/dev/sample";
import { QuickPrint } from "@/components/event/QuickPrint";
import { dayJobs } from "../event/data";

/** Development harness: the Submissions header and table with sample rows. */
export default async function DevSubmissions() {
  await connection();
  if (!harnessEnabled()) notFound();
  const now = new Date();
  const times = [0, 0, 1, 1, 1, 2, 3, 3, 5, 6, 6, 6, 6, 8, 9, 11, 12, 12, 13].map((d, i) => new Date(now.getTime() - d * 86400000 - i * 3600000).toISOString());
  const days = countByDay(times, "America/New_York", 14, now);
  const jobs = dayJobs().filter((j) => !j.completedAt);
  const rows = [["1001", "Lena Ortiz", "(555) 123-4567", "Food Fest", "Hoodie · Red · M × 2"], ["1002", "Sam Lee", "(555) 222-0101", "Food Fest", "Cap"], [null, "Ava Stone", "", "Amara & Daniel's Wedding", ""]];
  return (
    <>
      <Masthead sec="submissions" art="ribbons" title={<>Every <em>order</em> and reply</>} lede="Newest first. Open one to see every answer, its tracking link and its job.">
        <div className="sub-sum">
          <span className="fig"><b>{days[days.length - 1]!.count}</b>today</span>
          <span className="fig"><b>{days.reduce((n, d) => n + d.count, 0)}</b>in 14 days</span>
          <DayBars days={days} label="Submissions per day, last 14 days" />
        </div>
      </Masthead>
      <div className="toolbar sub-tools"><form className="sub-filter"><select aria-label="Form" defaultValue=""><option value="">All forms</option></select><button className="btn small" type="button">Show</button></form></div>
      <div className="tablewrap">
        <table className="list">
          <thead><tr><th>Order</th><th>Customer</th><th>Form</th><th>Item</th><th>Received</th><th><span className="sr-only">Print</span></th></tr></thead>
          <tbody>
            {rows.map(([n, name, phone, form, item], i) => (
              <tr key={i}>
                <td>{n ? <a className="stub" href="#">QTG-{n}</a> : <a className="btn small" href="#">View</a>}</td>
                <td><b style={{ fontWeight: 500 }}>{name}</b>{phone ? <div className="muted" style={{ fontSize: 12.5 }}>{phone}</div> : null}</td>
                <td>{form}</td><td className="muted">{item || "—"}</td><td className="muted">Dec {4 - i}, 2026, 9:1{i} AM</td>
                <td className="sub-print">{n && jobs[i] && <QuickPrint href={`/dev/event/print?kind=tickets&ids=${jobs[i]!.id}`} title={`Print QTG-${n} on a 4×6 label`} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
