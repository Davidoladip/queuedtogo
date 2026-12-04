"use client";

import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import "./guests.css";
import { MAX_INVITE_SEATS, STATE_LABEL, canEmail, inviteState, type Invitation, type InviteState } from "@/lib/invitations";
import { addInvitations, removeInvitation, sendInvitations, updateInvitation } from "@/server/actions/invitations";

type Filter = "all" | "draft" | "waiting" | "yes" | "no";
const FILTERS: [Filter, string][] = [["all", "Everyone"], ["draft", "Not sent"], ["waiting", "No reply yet"], ["yes", "Going"], ["no", "Not going"]];
const matches = (s: InviteState, f: Filter) =>
  f === "all" || (f === "draft" && s === "draft") || (f === "waiting" && (s === "draft" || s === "sent" || s === "opened")) || (f === "yes" && (s === "yes" || s === "waitlist")) || (f === "no" && s === "no");

/**
 * Personal invitations for one RSVP form: add guests (typed or pasted), set their places, email invitations
 * and reminders, copy each guest's private link, and see who has opened and replied.
 */
export function InvitationsPanel(p: {
  orgSlug: string; formId: string; linkBase: string; invitations: Invitation[]; canManage: boolean; live: boolean;
  inviteOnly: boolean; inviteOnlyDraft: boolean; emailOn: boolean; builderHref: string; notificationsHref: string;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [name, setName] = useState(""), [email, setEmail] = useState(""), [seats, setSeats] = useState(1);
  const [paste, setPaste] = useState(""), [showPaste, setShowPaste] = useState(false);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [edit, setEdit] = useState({ name: "", email: "", seats: 1 });
  const [copied, setCopied] = useState<string | null>(null);

  const list = p.invitations.map((i) => ({ ...i, state: inviteState(i) }));
  const shown = list.filter((i) => matches(i.state, filter));
  const stats = (() => {
    const s = { invited: list.length, emailed: 0, opened: 0, yesPeople: 0, yes: 0, no: 0, maybe: 0, waiting: 0, notSent: 0, remindable: 0, sendable: 0 };
    for (const i of list) {
      if (i.sent_at) s.emailed++;
      if (i.opened_at) s.opened++;
      if (i.state === "yes") { s.yes++; s.yesPeople += i.rsvp?.party_size ?? 1; }
      else if (i.state === "no") s.no++;
      else if (i.state === "maybe") s.maybe++;
      else if (i.state !== "waitlist") s.waiting++;
      if (!i.sent_at && !i.rsvp && canEmail(i).ok) s.sendable++;
      if (!i.sent_at && !i.rsvp) s.notSent++;
      if (i.sent_at && !i.rsvp && canEmail(i).ok) s.remindable++;
    }
    return s;
  })();

  const run = (fn: () => Promise<{ ok: true; message?: string } | { ok: false; error: string }>, done?: () => void) =>
    start(async () => {
      const r = await fn();
      if (r.ok) { setMsg(r.message ? { kind: "success", text: r.message } : null); done?.(); } else setMsg({ kind: "error", text: r.error });
    });
  const send = (ids: string[] | null, reminder: boolean) =>
    start(async () => {
      const r = await sendInvitations(p.orgSlug, p.formId, ids, { reminder, note });
      if (!r.ok) { setMsg({ kind: "error", text: r.error }); return; }
      const parts = [`${r.sent ? `Emailed ${r.sent} ${r.sent === 1 ? "guest" : "guests"}` : "No emails sent"}.`];
      if (r.failed) parts.push(`${r.failed} couldn't be sent; try them again later.`);
      if (r.skipped.length) parts.push(`Skipped ${r.skipped.length}: ${r.skipped.slice(0, 3).map((s) => `${s.name} (${s.why.toLowerCase()})`).join(", ")}${r.skipped.length > 3 ? "…" : ""}.`);
      if (r.more) parts.push("Press the button again to send the rest.");
      setMsg({ kind: r.sent || !r.failed ? "success" : "error", text: parts.join(" ") });
    });
  const copy = async (i: Invitation) => {
    try { await navigator.clipboard.writeText(p.linkBase + i.token); setCopied(i.id); setTimeout(() => setCopied((c) => (c === i.id ? null : c)), 2000); }
    catch { setMsg({ kind: "error", text: "Your browser blocked copying. Open the guest's link and copy it from the address bar." }); }
  };

  return (
    <div className="inv">
      {msg && <div className={`notice ${msg.kind}`} role={msg.kind === "error" ? "alert" : "status"}>{msg.text}</div>}

      <section className="inv-stats" aria-label="Summary">
        <div><b>{stats.invited}</b><span>Invited</span></div>
        <div><b>{stats.emailed}</b><span>Emailed</span></div>
        <div><b>{stats.opened}</b><span>Opened</span></div>
        <div><b>{stats.yes}</b><span>Going{stats.yesPeople > stats.yes ? ` (${stats.yesPeople} people)` : ""}</span></div>
        <div><b>{stats.no}</b><span>Not going</span></div>
        <div><b>{stats.waiting + stats.maybe}</b><span>No reply{stats.maybe ? ` or maybe` : ""}</span></div>
      </section>

      <div className="inv-access panel">
        {p.inviteOnly
          ? <p><b>Invitation only.</b> Only guests with a personal link can reply. The public link and QR code show an invitation-only message.</p>
          : <p><b>Anyone with the form&apos;s link can reply.</b> Personal links add the guest&apos;s name, their places and a greeting.{p.canManage && <> To accept only invited guests, turn on <b>Invitation only</b> in the form&apos;s <Link href={p.builderHref}>Settings</Link>{p.inviteOnlyDraft ? " (it's on in your draft: publish the form to apply it)" : ""}.</>}</p>}
        {!p.live && <p className="muted">Publish the form so guests can open their invitations.</p>}
      </div>

      {p.canManage && (
        <section className="panel inv-add" aria-labelledby="inv-add-h">
          <h2 id="inv-add-h">Add guests</h2>
          <form className="inv-row" onSubmit={(e) => { e.preventDefault(); run(() => addInvitations(p.orgSlug, p.formId, [name, email, String(seats)].filter(Boolean).join(", "), seats), () => { setName(""); setEmail(""); setSeats(1); }); }}>
            <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada and James Okafor" maxLength={120} required /></label>
            <label className="field"><span>Email (optional)</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ada@example.com" /></label>
            <label className="field inv-seats"><span>Places</span><input type="number" min={1} max={MAX_INVITE_SEATS} value={seats} onChange={(e) => setSeats(Math.max(1, Math.min(MAX_INVITE_SEATS, Number(e.target.value) || 1)))} /></label>
            <button className="btn primary" disabled={pending || !name.trim()}>Add guest</button>
          </form>
          <p className="muted inv-small">Places is how many people this invitation covers, including the guest (for example 2 for a couple). They can&apos;t RSVP for more.</p>
          <button type="button" className="linkbtn" aria-expanded={showPaste} onClick={() => setShowPaste((v) => !v)}>{showPaste ? "Hide the list box" : "Paste a list of guests"}</button>
          {showPaste && (
            <div className="inv-paste">
              <label className="field"><span>One guest per line: name, email, places (email and places are optional)</span>
                <textarea rows={6} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"Ada and James Okafor, ada@example.com, 2\nAunt Bisi, bisi@example.com\nTunde Bakare, 1"} />
              </label>
              <button type="button" className="btn" disabled={pending || !paste.trim()} onClick={() => run(() => addInvitations(p.orgSlug, p.formId, paste, 1), () => setPaste(""))}>Add these guests</button>
              <p className="muted inv-small">You can copy columns straight from a spreadsheet. People already invited (same email) are skipped.</p>
            </div>
          )}
        </section>
      )}

      {p.canManage && list.length > 0 && (
        <section className="panel inv-send" aria-labelledby="inv-send-h">
          <h2 id="inv-send-h">Send by email</h2>
          {!p.emailOn && <p className="notice">Email is off for your business. <Link href={p.notificationsHref}>Turn it on in Notifications</Link> to email invitations, or copy each guest&apos;s link below and send it yourself.</p>}
          <label className="field"><span>A personal note (optional, added to the email)</span>
            <textarea rows={2} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="We'd love to celebrate with you!" />
          </label>
          <div className="inv-actions">
            <button type="button" className="btn primary" disabled={pending || !p.emailOn || !p.live || stats.sendable === 0} onClick={() => send(null, false)}>
              {pending ? "Sending…" : `Email invitations to ${stats.sendable} ${stats.sendable === 1 ? "guest" : "guests"} not yet emailed`}
            </button>
            <button type="button" className="btn" disabled={pending || !p.emailOn || !p.live || stats.remindable === 0} onClick={() => send(list.filter((i) => i.sent_at && !i.rsvp).map((i) => i.id), true)}>
              {`Remind ${stats.remindable} who haven't replied`}
            </button>
          </div>
          <p className="muted inv-small">Each guest gets at most 5 emails, never twice within 12 hours, and none after they ask to stop. Guests without an email address need their link sent another way.{stats.notSent > stats.sendable ? ` ${stats.notSent - stats.sendable} not-yet-emailed ${stats.notSent - stats.sendable === 1 ? "guest has" : "guests have"} no email address.` : ""}</p>
        </section>
      )}

      <section className="panel inv-list" aria-labelledby="inv-list-h">
        <div className="inv-list-head">
          <h2 id="inv-list-h">Guests ({list.length})</h2>
          <div className="inv-filter" role="group" aria-label="Show">
            {FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
        </div>
        {list.length === 0 ? (
          <p className="muted">No one invited yet.{p.canManage ? " Add guests above." : ""}</p>
        ) : shown.length === 0 ? <p className="muted">No guests here.</p> : (
          <div className="inv-table-wrap">
            <table className="inv-table">
              <thead><tr><th scope="col">Guest</th><th scope="col">Places</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {shown.map((i) => editing === i.id ? (
                  <tr key={i.id}>
                    <td colSpan={4}>
                      <form className="inv-row" onSubmit={(e) => { e.preventDefault(); run(() => updateInvitation(p.orgSlug, i.id, edit), () => setEditing(null)); }}>
                        <label className="field"><span>Name</span><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={120} required /></label>
                        <label className="field"><span>Email</span><input type="email" value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></label>
                        <label className="field inv-seats"><span>Places</span><input type="number" min={1} max={MAX_INVITE_SEATS} value={edit.seats} onChange={(e) => setEdit({ ...edit, seats: Number(e.target.value) || 1 })} /></label>
                        <button className="btn primary" disabled={pending}>Save</button>
                        <button type="button" className="btn" onClick={() => setEditing(null)}>Cancel</button>
                      </form>
                    </td>
                  </tr>
                ) : (
                  <tr key={i.id}>
                    <td><b>{i.name}</b><span className="inv-email">{i.email ?? "No email"}{i.email_opt_out ? " · asked not to be emailed" : ""}</span></td>
                    <td>{i.rsvp && i.rsvp.status !== "no" ? `${i.rsvp.party_size} of ${i.party_max}` : i.party_max}</td>
                    <td><span className={`inv-pill s-${i.state}`}>{STATE_LABEL[i.state]}</span></td>
                    <td><div className="inv-acts">
                      <button type="button" className="btn small" onClick={() => copy(i)} aria-label={`${copied === i.id ? "Copied link" : "Copy link"} for ${i.name}`}>{copied === i.id ? "Copied link" : "Copy link"}</button>
                      {p.canManage && !i.rsvp && i.email && (
                        <button type="button" className="btn small" disabled={pending || !p.emailOn || !p.live || !canEmail(i).ok} title={canEmail(i).ok ? undefined : (canEmail(i) as { why: string }).why}
                          onClick={() => send([i.id], !!i.sent_at)} aria-label={`${i.sent_at ? "Email again" : "Email"} ${i.name}`}>{i.sent_at ? "Email again" : "Email"}</button>
                      )}
                      {p.canManage && <button type="button" className="btn ghost icon small" onClick={() => { setEditing(i.id); setEdit({ name: i.name, email: i.email ?? "", seats: i.party_max }); }} aria-label={`Edit ${i.name}`} title="Edit"><Pencil aria-hidden="true" /></button>}
                      {p.canManage && <button type="button" className="btn ghost icon small inv-drop" disabled={pending} aria-label={`Remove ${i.name}`} title="Remove"
                        onClick={() => { if (confirm(`Remove ${i.name}'s invitation? Their link will stop working.${i.rsvp ? " Their RSVP stays on the guest list." : ""}`)) run(() => removeInvitation(p.orgSlug, i.id)); }}><Trash2 aria-hidden="true" /></button>}
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
