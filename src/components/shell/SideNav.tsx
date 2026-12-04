"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { activeKey, NAV_GROUPS, SETTINGS_ITEM, type NavItem } from "./nav";
import { NavIcon } from "./NavIcon";

function Item({ it, orgSlug, on }: { it: NavItem; orgSlug: string; on: boolean }) {
  return (
    <Link href={`/w/${orgSlug}${it.path}`} className="side-link" aria-current={on ? "page" : undefined} title={it.label}>
      <NavIcon k={it.key} />
      <span className="side-label">{it.label}</span>
    </Link>
  );
}

/** Desktop sidebar links, grouped. Collapsing to icons is remembered in a cookie so the server renders it that way. */
export function SideNav({ orgSlug, collapsed }: { orgSlug: string; collapsed: boolean }) {
  const key = activeKey(usePathname(), orgSlug);
  const toggle = () => {
    const app = document.querySelector(".app");
    const min = !app?.classList.contains("side-min");
    app?.classList.toggle("side-min", min);
    document.cookie = `qtg_side=${min ? "min" : "full"}; path=/; max-age=31536000; samesite=lax`;
    const b = document.querySelector<HTMLButtonElement>(".side-collapse");
    b?.setAttribute("aria-label", min ? "Expand sidebar" : "Collapse sidebar");
    b?.setAttribute("aria-expanded", String(!min));
  };
  return (
    <>
      <nav className="side-nav" aria-label="Sections">
        {NAV_GROUPS.map((g, gi) => (
          <div className="side-group" key={gi}>
            {g.label && <div className="side-group-label">{g.label}</div>}
            {g.items.map((it) => <Item key={it.key} it={it} orgSlug={orgSlug} on={key === it.key} />)}
          </div>
        ))}
        <div className="side-group side-bottom">
          <Item it={SETTINGS_ITEM} orgSlug={orgSlug} on={key === "settings"} />
        </div>
      </nav>
      <button type="button" className="side-collapse" onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!collapsed}>
        <PanelLeftClose className="when-full" size={16} strokeWidth={1.75} aria-hidden="true" />
        <PanelLeftOpen className="when-min" size={16} strokeWidth={1.75} aria-hidden="true" />
      </button>
    </>
  );
}
