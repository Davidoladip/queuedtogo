import {
  AlignLeft, AtSign, Calendar, CircleDot, ExternalLink, Hash, Heading, Heart, Image, ListChecks, MailCheck, Minus, Palette, Phone,
  Pilcrow, Ruler, SeparatorHorizontal, SquareChevronDown, SquareCheck, Ticket, Type, Upload,
} from "lucide-react";
import type { FieldType } from "@/lib/design/engine";

const ICONS: Record<FieldType, typeof Type> = {
  short: Type, long: AlignLeft, email: AtSign, phone: Phone, number: Hash, choice: CircleDot, multi: ListChecks, rsvp: MailCheck,
  dropdown: SquareChevronDown, colors: Palette, icons: Heart, sizes: Ruler, tickets: Ticket, date: Calendar, upload: Upload,
  button: ExternalLink, heading: Heading, text: Pilcrow, divider: Minus, image: Image, page: SeparatorHorizontal, submit: SquareCheck,
};

/** The icon for a kind of block, used in the add palette and the question list. */
export function BlockIcon({ t, size = 16 }: { t: FieldType; size?: number }) {
  const I = ICONS[t] ?? Type;
  return <I size={size} strokeWidth={1.75} aria-hidden="true" />;
}

/** The add palette's groups, in order. */
export const BLOCK_GROUPS: { label: string; types: FieldType[] }[] = [
  { label: "Questions", types: ["short", "long", "email", "phone", "number", "date", "upload"] },
  { label: "Choices", types: ["choice", "multi", "dropdown", "rsvp", "colors", "icons", "sizes", "tickets"] },
  { label: "Layout", types: ["heading", "text", "image", "divider", "button", "page"] },
];
