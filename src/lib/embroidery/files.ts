// One production file for an order's lettering. Shared by the download routes and the order page preview.
import { digitize, lettering, letteringSvg } from "./lettering";
import { writeDst, writeJef, writePes } from "./formats";
import { letteringFileName, type OrderLettering } from "./order";

export const LETTERING_TYPES: Record<string, string> = { svg: "image/svg+xml", dst: "application/octet-stream", pes: "application/octet-stream", jef: "application/octet-stream" };
export const isLetteringType = (f: string) => Object.prototype.hasOwnProperty.call(LETTERING_TYPES, f);

export function letteringFile(item: OrderLettering, orderNumber: number, fmt: string): { name: string; body: string | Uint8Array; type: string } {
  const L = lettering(item.text, item.font, item.mm);
  const name = `${letteringFileName(orderNumber, item.text)}.${fmt}`;
  if (fmt === "svg") return { name, type: LETTERING_TYPES.svg, body: letteringSvg(L, item.color, `QTG-${orderNumber}: ${item.text} (${item.fontLabel}, ${item.mm} mm)`) };
  const p = digitize(L, parseInt(item.color.slice(1), 16), letteringFileName(orderNumber, item.text));
  return { name, type: LETTERING_TYPES[fmt], body: fmt === "dst" ? writeDst(p) : fmt === "pes" ? writePes(p) : writeJef(p) };
}

/** A download response for a lettering file. */
export function letteringResponse(item: OrderLettering, orderNumber: number, fmt: string): Response {
  const f = letteringFile(item, orderNumber, fmt);
  return new Response(f.body as BodyInit, {
    headers: { "Content-Type": f.type, "Content-Disposition": `attachment; filename="${f.name}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}

/** What the order page shows: the lettering preview and its download links. */
export function letteringPanel(items: OrderLettering[], orderNumber: number, base: string) {
  return items.map((l) => ({
    label: l.label, text: l.text, fontLabel: l.fontLabel, color: l.color, mm: l.mm, item: l.item,
    preview: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(letteringFile(l, orderNumber, "svg").body as string)}`,
    links: Object.fromEntries(["svg", "dst", "pes", "jef"].map((f) => [f, `${base}/${f}?field=${encodeURIComponent(l.fieldId)}`])) as { svg: string; dst: string; pes: string; jef: string },
  }));
}
