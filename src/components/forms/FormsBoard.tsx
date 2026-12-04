import Link from "next/link";
import { ExternalLink, Search } from "lucide-react";
import { Rings } from "@/components/art/Art";
import type { FlyerSpec } from "@/lib/design/flyer";
import { Flyer } from "./Flyer";
import "./forms.css";

export type BoardCard = { id: string; title: string; slug: string; status: string; submitLabel: string; rsvp: boolean; spec: FlyerSpec; when: string; count: number; open: number };
export type StarterCard = { key: string; name: string; title: string; meta: string; button: string; spec: FlyerSpec };

const STATUS: Record<string, { label: string; cls: string }> = {
  live: { label: "Live", cls: "good" }, closed: { label: "Closed", cls: "bad" }, draft: { label: "Draft", cls: "plain" },
};
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The business's event forms as a board of flyers, each in its own design; or, with none yet, an invitation. */
export function FormsBoard({ orgSlug, cards: all, starters, base = `/w/${orgSlug}`, q = "", status = "all", here }: {
  orgSlug: string; cards: BoardCard[]; starters: StarterCard[]; base?: string;
  /** Search text and status filter from the address (?q=&status=), and this page's path for the filter links. */
  q?: string; status?: string; here?: string;
}) {
  const cards = all;
  if (!cards.length) {
    return (
      <section className="fempty" aria-labelledby="fempty-h">
        <div className="fempty-copy">
          <h2 id="fempty-h">Make your first event form</h2>
          <p>Pick a template for your kind of event. It comes with the right questions and its own look, and you can change everything.</p>
          <Link className="btn primary" href={`${base}/forms/new`}>Browse templates</Link>
        </div>
        <ul className="fempty-fan" aria-label="Example templates">
          {starters.map((s) => (
            <li key={s.key}>
              <Link href={`${base}/forms/new?template=${s.key}`}>
                <Flyer spec={s.spec} title={s.title} meta={s.meta || undefined} button={s.button} />
                <span className="sr-only">{s.name} template</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );
  }
  const path = here ?? `${base}/forms`;
  const counts = { all: all.length, live: 0, draft: 0, closed: 0 } as Record<string, number>;
  for (const c of all) counts[c.status] = (counts[c.status] ?? 0) + 1;
  const needle = q.trim().toLowerCase();
  const shown = all.filter((c) => (status === "all" || c.status === status) && (!needle || `${c.title} ${c.when}`.toLowerCase().includes(needle)));
  const link = (st: string) => `${path}?${new URLSearchParams({ ...(needle ? { q } : {}), ...(st !== "all" ? { status: st } : {}) }).toString()}`.replace(/\?$/, "");
  return (
    <>
    {all.length > 3 && (
      <div className="toolbar ff-tools">
        <form className="search" action={path} role="search">
          <Search aria-hidden="true" />
          <input type="search" name="q" defaultValue={q} placeholder="Search forms" aria-label="Search forms" />
          {status !== "all" && <input type="hidden" name="status" value={status} />}
        </form>
        <nav className="seglinks" aria-label="Show forms">
          {(["all", "live", "draft", "closed"] as const).filter((k) => k === "all" || counts[k]).map((k) => (
            <Link key={k} href={link(k)} aria-current={status === k ? "page" : undefined}>{k === "all" ? "All" : STATUS[k].label}<span className="seg-n">{counts[k]}</span></Link>
          ))}
        </nav>
      </div>
    )}
    {shown.length === 0 && (
      <div className="panel empty">
        <Search className="empty-art" aria-hidden="true" strokeWidth={1.25} />
        <b>No forms match</b>
        <p>{needle ? <>Nothing called &ldquo;{q.trim()}&rdquo;{status !== "all" ? ` among ${STATUS[status]?.label.toLowerCase()} forms` : ""}.</> : "No forms with this status."}</p>
        <Link className="btn" href={path}>Show all forms</Link>
      </div>
    )}
    <ul className="fgrid" aria-label="Your event forms">
      {shown.map((c, i) => {
        const feat = i === 0 && status === "all" && !needle && shown.length >= 3;
        const st = STATUS[c.status] ?? STATUS.draft;
        const edit = `${base}/forms/${c.id}`;
        return (
          <li key={c.id} className={`fcard${feat ? " feat" : ""}`}>
            {feat && <div className="feat-art" aria-hidden="true"><Rings /></div>}
            <Link href={edit} className="fcard-art" tabIndex={-1} aria-hidden="true">
              <Flyer spec={c.spec} title={c.title} meta={c.when || undefined} button={c.submitLabel}>
                <span className={`pill ${st.cls} fly-badge st-${c.status}`}>{c.status === "live" && <i className="live-dot" />}{st.label}</span>
              </Flyer>
            </Link>
            <div className="fcard-body">
              <h2 className="fcard-title"><Link href={edit}>{c.title}</Link></h2>
              <p className="fcard-when">{c.when || (c.status === "draft" ? "No date yet" : "")}<span className="sr-only">. Status: {st.label}</span></p>
              {feat ? (
                <div className="feat-nums">
                  <span><b>{c.count}</b>{c.rsvp ? (c.count === 1 ? "reply" : "replies") : (c.count === 1 ? "order" : "orders")}</span>
                  {!c.rsvp && <span><b>{c.open}</b>in production</span>}
                </div>
              ) : (
                <p className="fcard-nums">
                  {c.rsvp ? plural(c.count, "reply", "replies") : plural(c.count, "order")}
                  {!c.rsvp && c.open > 0 && <>, {c.open} in production</>}
                </p>
              )}
              <div className="fcard-acts">
                <Link className="btn small" href={edit} aria-label={`Edit ${c.title}`}>Edit</Link>
                {c.count > 0 && <Link className="btn small ghost" href={c.rsvp ? `${base}/guests?form=${c.id}` : `${base}/submissions?form=${c.id}`}>{c.rsvp ? "Guests" : "Orders"}</Link>}
                {c.status === "live" && <a className="btn small ghost icon fcard-open" href={`/f/${orgSlug}/${c.slug}`} target="_blank" rel="noopener noreferrer" title="Open form" aria-label={`Open ${c.title} (opens in a new tab)`}><ExternalLink aria-hidden="true" /></a>}
              </div>
            </div>
          </li>
        );
      })}
      {status === "all" && !needle && <li className="fcard fcard-new">
        <Link href={`${base}/forms/new`} className="fnew">
          <span className="fnew-plus" aria-hidden="true" />
          <b>New form</b>
          <span>Start from a template for markets, food trucks, concerts, weddings and more.</span>
        </Link>
      </li>}
    </ul>
    {status === "all" && !needle && starters.length > 0 && (
      <section className="tstrip" aria-labelledby="tstrip-h">
        <div className="tstrip-head"><h2 id="tstrip-h">Start from a template</h2><Link href={`${base}/forms/new`} className="td-more">All templates</Link></div>
        <ul className="tstrip-row">
          {starters.slice(0, 6).map((t) => (
            <li key={t.key}>
              <Link href={`${base}/forms/new?template=${t.key}`} className="tstrip-i">
                <span className="tstrip-fly" aria-hidden="true"><Flyer spec={t.spec} title={t.title} meta={t.meta || undefined} button={t.button} /></span>
                <span className="tstrip-name">{t.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    )}
    </>
  );
}
