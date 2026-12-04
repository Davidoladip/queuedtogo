import Link from "next/link";

/** Tabs within one section (Settings → Business & team | Messages). The current one is marked for screen readers. */
export function SubTabs({ label, tabs, current }: { label: string; tabs: { href: string; label: string }[]; current: string }) {
  return (
    <nav className="subtabs" aria-label={label}>
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className="subtab" aria-current={t.href === current ? "page" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}

export const settingsTabs = (slug: string) => [
  { href: `/w/${slug}/settings`, label: "Business & team" },
  { href: `/w/${slug}/settings/messages`, label: "Messages" },
];
export const submissionTabs = (slug: string) => [
  { href: `/w/${slug}/submissions`, label: "All submissions" },
  { href: `/w/${slug}/submissions/tracking`, label: "Tracking links" },
];
