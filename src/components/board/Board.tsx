"use client";

import "./board.css";
import Link from "next/link";
import { ArrowRight, CalendarClock, Check, Flag, Mail, MessageSquare, Search, Settings2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useUrlState } from "@/lib/hooks/useUrlState";
import {
  CHANNEL_LABEL, DONE_DAYS, dueState, formatDay, initials, nextStage, orderedStages, priorityLabel, sortJobs,
  type ActionResult, type BoardJob, type BoardMember, type BoardStage,
} from "@/lib/board";

type Props = {
  stages: BoardStage[];
  jobs: BoardJob[];
  members: BoardMember[];
  forms: { id: string; title: string }[];
  me: string;
  today: string;
  /** Base link for a job, e.g. "/w/acme/board/" (the job id is appended). */
  jobHref: string;
  stagesHref: string | null;
  move: (jobId: string, fromStageId: string, toStageId: string) => Promise<ActionResult>;
  /** Seconds between automatic refreshes, so moves by teammates and new orders appear. */
  refreshEvery?: number;
  /** Filters to open with (from the address: ?form=…&who=…&q=…), so a refresh keeps them. */
  filters?: { form?: string; who?: string; q?: string };
};

type Toast = { text: string; bad?: boolean } | null;

export function Board(p: Props) {
  const router = useRouter();
  const stages = useMemo(() => orderedStages(p.stages), [p.stages]);
  const [jobs, setJobs] = useState(p.jobs);
  const [prevJobs, setPrevJobs] = useState(p.jobs);
  if (p.jobs !== prevJobs) { setPrevJobs(p.jobs); setJobs(p.jobs); }

  const f0 = p.filters ?? {};
  const [form, setForm] = useState(() => (f0.form && p.forms.some((f) => f.id === f0.form) ? f0.form : "all"));
  const [who, setWho] = useState(() => (f0.who && (["me", "none"].includes(f0.who) || p.members.some((m) => m.id === f0.who && m.id !== p.me)) ? f0.who : "all"));
  const [q, setQ] = useState(() => (f0.q ?? "").slice(0, 80));
  // Keep the filters in the address, so a refresh or coming back from a job keeps them.
  useUrlState({ form, who, q }, { form: "all", who: "all" });
  const [over, setOver] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<Toast>(null);
  const [live, setLive] = useState("");
  const [, startTransition] = useTransition();
  const busy = useRef(0);

  // Keep the board current: teammates' moves and new orders appear without a reload.
  useEffect(() => {
    const tick = () => { if (!busy.current && document.visibilityState === "visible") startTransition(() => router.refresh()); };
    const id = window.setInterval(tick, (p.refreshEvery ?? 30) * 1000);
    const onVis = () => { if (document.visibilityState === "visible") tick(); };
    document.addEventListener("visibilitychange", onVis);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onVis); };
  }, [router, p.refreshEvery]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), toast.bad ? 7000 : 3500);
    return () => window.clearTimeout(id);
  }, [toast]);

  const people = useMemo(() => new Map(p.members.map((m) => [m.id, m.name])), [p.members]);
  const pictures = useMemo(() => new Map(p.members.map((m) => [m.id, m.picture ?? null])), [p.members]);
  const stageById = useMemo(() => new Map(stages.map((s) => [s.id, s])), [stages]);

  const term = q.trim().toLowerCase().replace(/^qtg-?/, "");
  const shown = jobs.filter((j) =>
    (form === "all" || j.formId === form)
    && (who === "all" || (who === "me" ? j.assigneeId === p.me : who === "none" ? !j.assigneeId : j.assigneeId === who))
    && (!term || String(j.number).includes(term) || (j.customerName ?? "").toLowerCase().includes(term) || j.title.toLowerCase().includes(term)));

  const open = shown.filter((j) => !stageById.get(j.stageId)?.isFinal);
  const states = open.map((j) => dueState(j, stageById.get(j.stageId), p.today));
  const overdue = states.filter((s) => s === "overdue").length;
  const dueToday = states.filter((s) => s === "today").length;
  const unassigned = open.filter((j) => !j.assigneeId).length;

  async function doMove(jobId: string, toStageId: string) {
    const job = jobs.find((j) => j.id === jobId);
    if (!job || job.stageId === toStageId || pending.has(jobId)) return;
    const from = job.stageId;
    const to = stageById.get(toStageId);
    if (!to) return;
    busy.current++;
    setPending((s) => new Set(s).add(jobId));
    setJobs((list) => list.map((j) => (j.id === jobId ? { ...j, stageId: toStageId, completedAt: to.isFinal ? j.completedAt ?? new Date().toISOString() : null } : j)));
    let r: ActionResult;
    try {
      r = await p.move(jobId, from, toStageId);
    } catch {
      r = { ok: false, error: "We couldn't reach the server. Check your connection and try again." };
    }
    busy.current--;
    setPending((s) => { const n = new Set(s); n.delete(jobId); return n; });
    if (r.ok) {
      setLive(`QTG-${job.number} moved to ${to.name}.`);
      setToast({ text: `QTG-${job.number} moved to ${to.name}.` });
    } else {
      setJobs((list) => list.map((j) => (j.id === jobId ? { ...j, stageId: from, completedAt: job.completedAt } : j)));
      setLive(r.error);
      setToast({ text: r.error, bad: true });
    }
    startTransition(() => router.refresh());
  }

  return (
    <div className="qb">
      <div className="metrics qb-metrics" aria-label="Summary" role="group">
        <div className="metric"><b>{open.length}</b><span>Open jobs</span></div>
        <div className={`metric${dueToday ? " attn" : ""}`}><b>{dueToday}</b><span>Due today</span></div>
        <div className={`metric${overdue ? " alert" : ""}`}><b>{overdue}</b><span>Overdue</span></div>
        <div className="metric"><b>{unassigned}</b><span>Unassigned</span></div>
      </div>

      <div className="toolbar boardtools">
        <div className="search">
          <Search aria-hidden="true" />
          <input type="search" placeholder="Search by order number or name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search jobs" />
        </div>
        <label className="sr-only" htmlFor="qb-form">Form</label>
          <select id="qb-form" value={form} onChange={(e) => setForm(e.target.value)} aria-label="Show jobs from">
            <option value="all">All forms</option>
            {p.forms.map((f) => <option key={f.id} value={f.id}>{f.title}</option>)}
          </select>
        <label className="sr-only" htmlFor="qb-who">Person</label>
          <select id="qb-who" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Show jobs for">
            <option value="all">Everyone</option>
            <option value="me">My jobs</option>
            <option value="none">Unassigned</option>
            {p.members.filter((m) => m.id !== p.me).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        {p.stagesHref && <Link href={p.stagesHref} className="btn ghost qb-stages"><Settings2 aria-hidden="true" />Edit stages</Link>}
      </div>

      <div className="board-scroll">
        <div className="board">
          {stages.map((s, si) => {
            const list = sortJobs(shown.filter((j) => j.stageId === s.id));
            return (
              <section
                key={s.id}
                className={`col${over === s.id ? " over" : ""}`}
                style={{ "--c": s.color } as React.CSSProperties}
                aria-label={s.name}
                data-stage={s.id}
                onDragOver={(e) => { if (!dragging) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (over !== s.id) setOver(s.id); }}
                onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}
                onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData("text/x-qtg-job") || dragging; setDragging(null); if (id) void doMove(id, s.id); }}
              >
                <div className="col-head" style={{ "--c": s.color } as React.CSSProperties}><span className="col-ix" aria-hidden="true">{String(si + 1).padStart(2, "0")}</span><span className="col-name">{s.name}</span><span className="count">{list.length}</span></div>
                {s.isFinal && <div className="col-note">Finished in the last {DONE_DAYS} days</div>}
                {list.length ? list.map((j) => (
                  <Ticket
                    key={j.id}
                    job={j}
                    next={s.isFinal ? null : nextStage(stages, s.id)}
                    stage={s}
                    today={p.today}
                    assignee={j.assigneeId ? people.get(j.assigneeId) ?? null : null}
                    picture={j.assigneeId ? pictures.get(j.assigneeId) ?? null : null}
                    href={p.jobHref + j.id}
                    pending={pending.has(j.id)}
                    dragging={dragging === j.id}
                    onDragStart={(e) => { e.dataTransfer.setData("text/x-qtg-job", j.id); e.dataTransfer.effectAllowed = "move"; setDragging(j.id); }}
                    onDragEnd={() => { setDragging(null); setOver(null); }}
                    onMove={(to) => void doMove(j.id, to)}
                  />
                )) : <div className="empty-col">
                    <svg viewBox="0 0 120 64" aria-hidden="true" focusable="false"><rect x="6" y="10" width="108" height="44" rx="8" /><path d="M30 10 V54" /><circle cx="18" cy="32" r="4" /><path d="M44 26 H96 M44 38 H78" /></svg>
                    <span>{dragging ? "Drop here" : "Nothing here"}</span>
                  </div>}
              </section>
            );
          })}
        </div>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{live}</p>
      {toast && <div className={`toast${toast.bad ? " bad" : ""}`} role={toast.bad ? "alert" : "status"}>{toast.text}</div>}
    </div>
  );
}

/** How close a deadline is, as a bar: full when due today or late, emptier the further away (two-week horizon). */
function dlPct(due: string, today: string): number {
  const days = Math.round((Date.parse(due + "T12:00:00Z") - Date.parse(today + "T12:00:00Z")) / 86400000);
  return days <= 0 ? 100 : Math.max(8, Math.round(100 - (Math.min(days, 14) / 14) * 92));
}

function Ticket({ job: j, next, stage, today, assignee, picture, href, pending, dragging, onDragStart, onDragEnd, onMove }: {
  job: BoardJob; next: BoardStage | null; stage: BoardStage; today: string; assignee: string | null; picture: string | null; href: string;
  pending: boolean; dragging: boolean;
  onDragStart: (e: React.DragEvent) => void; onDragEnd: () => void; onMove: (to: string) => void;
}) {
  const st = dueState(j, stage, today);
  const pri = j.priority >= 2 ? "urgent" : j.priority === 1 ? "high" : "";
  return (
    <article
      className={`ticket${pri ? " " + pri : ""}${dragging ? " dragging" : ""}${pending ? " pending" : ""}`}
      draggable={!pending}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      data-job={j.number}
      aria-busy={pending || undefined}
    >
      <Link className="t-open" href={href} draggable={false} aria-label={`Open order QTG-${j.number}`} />
      <div className="t-top">
        <span className="stub t-num">QTG-{j.number}</span>
        {pri && <span className={`t-pri ${pri}`} title={`${priorityLabel(j.priority)} priority`}><Flag aria-hidden="true" />{priorityLabel(j.priority)}</span>}
        {j.channel && (
          <span className={`chan${j.consent ? "" : " off"}`} title={j.consent ? `Gets ${CHANNEL_LABEL[j.channel] ?? j.channel} updates` : "Didn't agree to updates"}>
            {j.channel === "email" ? <Mail aria-hidden="true" /> : <MessageSquare aria-hidden="true" />}
            <span className="sr-only">{CHANNEL_LABEL[j.channel] ?? j.channel}{j.consent ? " updates" : " updates off"}</span>
          </span>
        )}
      </div>
      <div className="t-body">
        <div className="t-cust">{j.customerName ?? j.title}</div>
        {j.summary && <div className="t-item">{j.summary}</div>}
        {j.formTitle && <span className="formtag">{j.formTitle}</span>}
      </div>
      <div className="t-foot">
        {st === "done" ? <span className="due done"><Check aria-hidden="true" />Done</span>
          : j.dueDate ? <span className={`due ${st ?? ""}`}><CalendarClock aria-hidden="true" />{st === "overdue" ? "Overdue · " : st === "today" ? "Today · " : ""}{formatDay(j.dueDate)}</span>
          : <span className="due none">No due date</span>}
        {assignee ? (picture
          // eslint-disable-next-line @next/next/no-img-element -- tiny pre-sized image from our own storage
          ? <span className="avatar sm has-img" title={assignee}><img src={picture} alt="" width={48} height={48} decoding="async" draggable={false} /><span className="sr-only">Assigned to {assignee}</span></span>
          : <span className="avatar sm" title={assignee}><span aria-hidden="true">{initials(assignee)}</span><span className="sr-only">Assigned to {assignee}</span></span>)
          : <span className="avatar sm none" title="Unassigned"><span aria-hidden="true">?</span><span className="sr-only">Unassigned</span></span>}
        {next && (
          <button type="button" className="t-next" disabled={pending} onClick={() => onMove(next.id)} aria-label={`Move to ${next.name}`} title={`Move to ${next.name}`}>
            <ArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
      {j.dueDate && st !== "done" && <span className={`t-dl ${st ?? ""}`} aria-hidden="true" style={{ ["--p" as string]: `${dlPct(j.dueDate, today)}%` }} />}
    </article>
  );
}
