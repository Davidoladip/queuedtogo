/** The workspace sections, grouped as they appear in the sidebar. One list drives the sidebar, the phone bar and "More". */
export type NavKey = "today" | "forms" | "submissions" | "board" | "event" | "guests" | "payments" | "billing" | "settings";
export type NavItem = { key: NavKey; label: string; path: string };
export const NAV_GROUPS: { label: string | null; items: NavItem[] }[] = [
  { label: null, items: [{ key: "today", label: "Today", path: "" }] },
  {
    label: "Run",
    items: [
      { key: "forms", label: "Forms", path: "/forms" },
      { key: "submissions", label: "Submissions", path: "/submissions" },
      { key: "board", label: "Production board", path: "/board" },
      { key: "event", label: "Event day", path: "/event" },
      { key: "guests", label: "Guests", path: "/guests" },
    ],
  },
  { label: "Money", items: [{ key: "payments", label: "Get paid", path: "/payments" }, { key: "billing", label: "Billing", path: "/billing" }] },
];
export const SETTINGS_ITEM: NavItem = { key: "settings", label: "Settings", path: "/settings" };
/** The four sections on the phone's bottom bar; everything else is under More. */
export const PHONE_KEYS: NavKey[] = ["today", "forms", "board", "guests"];
export const ALL_ITEMS: NavItem[] = [...NAV_GROUPS.flatMap((g) => g.items), SETTINGS_ITEM];

/** Which section a path belongs to ("/w/acme/board/123" → board). Old addresses map to where they live now. */
export function activeKey(path: string, orgSlug: string): NavKey | null {
  const base = `/w/${orgSlug}`;
  // The development harness serves the same screens under /dev/.
  const rel = path.startsWith(base) ? path.slice(base.length) : path.startsWith("/dev/") ? path.slice(4) : null;
  if (rel === null) return null;
  const seg = rel.split("/").filter(Boolean)[0] ?? "";
  if (seg === "" || seg === "today") return "today";
  if (seg === "notifications") return "settings";
  if (seg === "tracking") return "submissions";
  return (ALL_ITEMS.find((i) => i.path === "/" + seg)?.key) ?? null;
}
