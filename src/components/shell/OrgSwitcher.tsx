import Link from "next/link";
import { Check, ChevronsUpDown, Plus } from "lucide-react";

/** The business you're working in, as a menu: other businesses you belong to, and making a new one. */
export function OrgSwitcher({ current, orgs }: { current: string; orgs: { slug: string; name: string }[] }) {
  const me = orgs.find((o) => o.slug === current) ?? orgs[0];
  const name = me?.name ?? "Your business";
  return (
    <details className="menu org-menu">
      <summary className="org-btn" title="Switch business">
        <span className="org-mark" aria-hidden="true" data-l={name.trim().charAt(0).toUpperCase() || "Q"} />
        <span className="org-name side-label">{name}<span className="sr-only">, switch business</span></span>
        <ChevronsUpDown className="side-label" size={15} strokeWidth={1.75} aria-hidden="true" />
      </summary>
      <div className="menu-pop org-pop">
        <div className="who">Your businesses</div>
        {orgs.map((o) => (
          <Link key={o.slug} href={`/w/${o.slug}`} aria-current={o.slug === current ? "true" : undefined}>
            <span className="org-mark small" aria-hidden="true" data-l={o.name.trim().charAt(0).toUpperCase()} />
            <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>{o.name}</span>
            {o.slug === current && <Check size={15} aria-hidden="true" />}
          </Link>
        ))}
        <hr />
        <Link href="/onboarding"><Plus size={16} aria-hidden="true" />Create another business</Link>
      </div>
    </details>
  );
}
