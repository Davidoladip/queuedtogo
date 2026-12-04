import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, CheckCircle2, Clock, Inbox, KanbanSquare, Plus, Users } from "lucide-react";
import { ago, type TodayView } from "@/lib/today";
import { Masthead } from "@/components/ui/Masthead";
import { Blueprint, Rings } from "@/components/art/Art";
import "./today.css";

const fmtDue = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const initials = (n: string | null) => (n ?? "?").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

/** The Today home: what needs you, what's moving, what's next, what just came in. */
export function Today({ view, base, hello, dateLine, now }: { view: TodayView; base: string; hello: string; dateLine: string; now: string }) {
  const { metrics: m, attention, pipeline, overdue, dueToday, upcoming, recent, firstRun } = view;
  const openTotal = pipeline.reduce((n, s) => n + s.count, 0);
  const dueList = [...overdue.map((j) => ({ j, late: true })), ...dueToday.map((j) => ({ j, late: false }))].slice(0, 6);

  const lede = !firstRun.hasForm ? "Let's get your first event live."
    : [m.overdue ? `${m.overdue} overdue` : null, m.dueToday ? `${m.dueToday} due today` : null, upcoming[0] ? `${upcoming[0].title} ${upcoming[0].daysAway === 0 ? "is today" : upcoming[0].daysAway === 1 ? "is tomorrow" : `in ${upcoming[0].daysAway} days`}` : null].filter(Boolean).join(" · ") || "Everything is on track.";
  const [hi, ...rest] = hello.split(", ");
  return (
    <div className="td">
      <Masthead sec="today" tone="dark" art="ribbons"
        back={<p className="td-date">{dateLine}</p>}
        title={<>{hi}{rest.length ? <>, <em>{rest.join(", ")}</em></> : null}</>}
        lede={lede}
        actions={<>
          {firstRun.hasForm && <Link href={`${base}/board`} className="btn td-hide-phone"><KanbanSquare aria-hidden="true" />Open board</Link>}
          <Link href={`${base}/forms/new`} className="btn primary"><Plus aria-hidden="true" />New form</Link>
        </>}
      >
        {firstRun.hasForm && (
          <div className="metrics td-metrics">
            <Link href={`${base}/board`} className="metric"><b>{m.open}</b><span>Open jobs</span></Link>
            <Link href={`${base}/board`} className={`metric${m.dueToday ? " attn" : ""}`}><b>{m.dueToday}</b><span>Due today</span></Link>
            <Link href={`${base}/board`} className={`metric${m.overdue ? " alert" : ""}`}><b>{m.overdue}</b><span>Overdue</span></Link>
            <Link href={`${base}/submissions`} className="metric"><b>{m.newThisWeek}</b><span>New this week</span></Link>
            {m.coming !== null && <Link href={`${base}/guests`} className="metric"><b>{m.coming}</b><span>Guests coming</span></Link>}
          </div>
        )}
      </Masthead>

      {!firstRun.hasForm ? <FirstRun base={base} hasPlan={firstRun.hasPlan} /> : (
        <>
          <div className="td-grid">
            <section className="panel td-attn" aria-labelledby="td-attn-h">
              <div className="td-h"><h2 id="td-attn-h">Needs you</h2>{attention.length > 0 && <span className="pill plain">{attention.length}</span>}</div>
              {attention.length ? (
                <ul className="td-alist">
                  {attention.map((a) => (
                    <li key={a.key} className={`td-a ${a.tone}`}>
                      <span className="td-a-ic" aria-hidden="true">{a.tone === "bad" ? <AlertTriangle /> : a.tone === "attn" ? <Clock /> : <Users />}</span>
                      <div className="td-a-tx"><b>{a.title}</b><span>{a.detail}</span></div>
                      <Link href={a.href} className="btn small">{a.action}</Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="td-calm"><div className="td-calm-art"><Rings /></div><div><b>You&apos;re all caught up</b><span>Nothing is late, due today or waiting on someone.</span></div></div>
              )}
            </section>

            <section className="td-events-wrap" aria-labelledby="td-up-h">
              <div className="td-h"><h2 id="td-up-h">Coming up</h2><Link href={`${base}/forms`} className="td-more">Forms <ArrowRight aria-hidden="true" /></Link></div>
              {upcoming.length ? (
                <ul className="td-events">
                  {upcoming.map((f) => {
                    const d = new Date(f.eventDate! + "T12:00:00Z");
                    return (
                      <li key={f.id}>
                        <Link href={`${base}/forms/${f.id}`} className={`td-ev ${f.mode}`}>
                          <span className="td-cal" aria-hidden="true"><small>{d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" })}</small><b>{d.getUTCDate()}</b><i>{d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })}</i></span>
                          <span className="td-ev-tx">
                            <b>{f.title}</b>
                            <span>{f.daysAway === 0 ? "Today" : f.daysAway === 1 ? "Tomorrow" : `In ${f.daysAway} days`}{f.venue ? ` · ${f.venue}` : ""}</span>
                            <span className="td-ev-n">{f.mode === "rsvp" ? `${f.coming} coming · ${f.replies} ${f.replies === 1 ? "reply" : "replies"}` : `${f.orders} ${f.orders === 1 ? "order" : "orders"}`}{f.status !== "live" && <span className="pill plain">{f.status === "draft" ? "Draft" : f.status}</span>}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="panel td-calm quiet"><CalendarDays aria-hidden="true" /><div><b>No dated events ahead</b><span>Add an event date to a form to see it here.</span></div></div>
              )}
            </section>
          </div>

          <section className="panel td-flow-panel" aria-labelledby="td-pipe-h">
            <div className="td-flow-bg" aria-hidden="true"><Blueprint /></div>
            <div className="td-h"><h2 id="td-pipe-h">Production flow</h2><span className="muted td-flow-sum">{openTotal} open across {pipeline.length} stages</span><Link href={`${base}/board`} className="td-more">Board <ArrowRight aria-hidden="true" /></Link></div>
            <ol className="td-flow" aria-label={pipeline.map((s) => `${s.name}: ${s.count}`).join(", ")} style={{ ["--n" as string]: pipeline.length }}>
              {pipeline.map((s, i) => (
                <li key={s.id} className={s.count ? "has" : ""} style={{ ["--c" as string]: s.color }}>
                  <span className="td-node"><b>{s.count}</b></span>
                  <span className="td-step">Stage {i + 1}</span>
                  <span className="td-sname">{s.name}</span>
                </li>
              ))}
            </ol>
            {!openTotal && <p className="muted td-empty-line">No open jobs. New orders land in the first stage automatically.</p>}
            {dueList.length > 0 && (
              <>
                <h3 className="td-sub">Due next</h3>
                <ul className="td-jobs">
                  {dueList.map(({ j, late }) => (
                    <li key={j.id}>
                      <Link href={`${base}/board/${j.id}`} className="td-job">
                        <span className="stub">QTG-{j.number}</span>
                        <span className="td-job-who"><b>{j.customerName || j.title}</b><span>{j.summary || j.formTitle || ""}</span></span>
                        <span className={`pill ${late ? "bad" : "warn"}`}>{late ? `Late · ${fmtDue(j.dueDate!)}` : "Today"}</span>
                        <span className="avatar" title={j.assignee ?? "Unassigned"} aria-label={j.assignee ? `Assigned to ${j.assignee}` : "Unassigned"}>{j.assignee ? initials(j.assignee) : "–"}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>

          <section className="panel td-feed-panel" aria-labelledby="td-new-h">
            <div className="td-h"><h2 id="td-new-h">Just in</h2><Link href={`${base}/submissions`} className="td-more">All submissions <ArrowRight aria-hidden="true" /></Link></div>
            {recent.length ? (
              <ol className="td-feed">
                {recent.map((s) => (
                  <li key={s.id}>
                    <Link href={`${base}/submissions/${s.id}`} className="td-feed-i">
                      <span className="td-tl-dot" aria-hidden="true" />
                      <span className="avatar">{initials(s.name)}</span>
                      <span className="td-feed-tx"><b>{s.name || "Someone"}</b><span>{s.jobNumber ? `Order QTG-${s.jobNumber} · ` : "Reply · "}{s.formTitle ?? "A form"}</span></span>
                      <time dateTime={s.createdAt}>{ago(s.createdAt, now)}</time>
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <div className="td-calm quiet"><Inbox aria-hidden="true" /><div><b>Nothing yet</b><span>Orders and replies appear here the moment they arrive.</span></div></div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

/** A brand-new business: the steps to a first live form. */
function FirstRun({ base, hasPlan }: { base: string; hasPlan: boolean }) {
  const steps = [
    { done: false, title: "Make your first form", text: "Start from a template for orders, tickets, RSVPs or invitations, and make it yours.", href: `${base}/forms/new`, cta: "Choose a template" },
    { done: hasPlan, title: "Choose a plan", text: "Build and test as much as you like. A plan or a one-time event pass lets guests use it.", href: `${base}/billing`, cta: "See plans" },
    { done: false, title: "Publish and share the link", text: "Post the link or QR code. Orders land on your board; replies on your guest list.", href: `${base}/forms`, cta: null },
    { done: false, title: "Bring your team", text: "Invite the people who make orders or work the door.", href: `${base}/settings#team`, cta: "Invite" },
  ];
  return (
    <section className="panel td-first" aria-labelledby="td-first-h">
      <div className="td-first-head">
        <h2 id="td-first-h">Let&apos;s get your first event live</h2>
        <p className="muted">Four steps. Most people are done in ten minutes.</p>
      </div>
      <ol className="td-steps">
        {steps.map((s, i) => (
          <li key={s.title} className={s.done ? "done" : ""}>
            <span className="td-step-n" aria-hidden="true">{s.done ? <CheckCircle2 /> : i + 1}</span>
            <div><b>{s.title}{s.done && <span className="sr-only"> (done)</span>}</b><p>{s.text}</p></div>
            {s.cta && !s.done && <Link href={s.href} className={`btn small${i === 0 ? " primary" : ""}`}>{s.cta}</Link>}
          </li>
        ))}
      </ol>
    </section>
  );
}
