import { Banknote, CalendarCheck2, CreditCard, FileText, Inbox, KanbanSquare, Settings, Sun, Users } from "lucide-react";
import type { NavKey } from "./nav";

const ICONS = { today: Sun, forms: FileText, submissions: Inbox, board: KanbanSquare, event: CalendarCheck2, guests: Users, payments: Banknote, billing: CreditCard, settings: Settings } as const;

export function NavIcon({ k, size = 18 }: { k: NavKey; size?: number }) {
  const I = ICONS[k];
  return <I size={size} strokeWidth={1.75} aria-hidden="true" />;
}
