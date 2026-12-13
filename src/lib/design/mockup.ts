// Live personalization preview: a short or long answer drawn on a mock-up of the item being personalised,
// as the customer types. Shared by the form (live preview), the builder (settings) and the server
// (production files), so all three agree on which item, font, colour and size the lettering uses.
import type { FormField, FormModel, ImageRef } from "./engine";
import { FONT_CATALOG } from "./fonts";

/** Where the lettering sits on one item photo, in % of the photo, plus a rotation in degrees. */
export type MockBox = { x: number; y: number; w: number; h: number; r: number };
export type MockLook = "thread" | "engrave" | "print";
export const MOCK_LOOKS: [MockLook, string][] = [["thread", "Embroidery"], ["engrave", "Engraving"], ["print", "Print"]];

export type Mockup = {
  on: boolean;
  /** The question whose options are the items (each option's artwork is its photo); null uses `image`. */
  items: string | null;
  /** One mock-up photo, when there's no items question. */
  image: ImageRef | null;
  /** Lettering area per item: option index as a string, or "own" for `image`. */
  boxes: Record<string, MockBox>;
  /** The question the customer picks a font with; null uses `font`. */
  fontFrom: string | null;
  /** Font per option of `fontFrom`; "" uses the font that option's button is styled with. */
  fontMap: string[];
  /** The font when there's no font question (a catalogue key, or "head" / "body" for the form's fonts). */
  font: string;
  /** The colour question (swatches) the lettering colour follows; null uses `color`. */
  colorFrom: string | null;
  /** A thread colour fixed for one item (by item key), overriding the customer's pick and the default. */
  itemColor: Record<string, string>;
  color: string;
  look: MockLook;
  /** Lettering height in the production files, in millimetres (the height of a capital letter). */
  mm: number;
};

export const MOCK_DEFAULT_BOX: MockBox = { x: 30, y: 38, w: 40, h: 18, r: 0 };
export const MOCK_DEFAULT: Mockup = { on: false, items: null, image: null, boxes: {}, fontFrom: null, fontMap: [], font: "head", colorFrom: null, itemColor: {}, color: "#1A1A1A", look: "thread", mm: 25 };
export const MOCK_MM: [number, number] = [5, 150];

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
const clamp = (v: unknown, lo: number, hi: number, d: number) => { const n = Number(v); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n * 10) / 10)) : d; };
const fontKey = (v: unknown, d: string) => (typeof v === "string" && (v === "head" || v === "body" || v in FONT_CATALOG) ? v : d);

function normBox(raw: unknown): MockBox | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const x = clamp(b.x, 0, 98, MOCK_DEFAULT_BOX.x), y = clamp(b.y, 0, 98, MOCK_DEFAULT_BOX.y);
  return { x, y, w: clamp(b.w, 2, 100 - x, MOCK_DEFAULT_BOX.w), h: clamp(b.h, 2, 100 - y, MOCK_DEFAULT_BOX.h), r: clamp(b.r, -90, 90, 0) };
}

/** Cleans stored settings (clamps numbers, drops unknown keys); null when there's nothing to keep. */
export function normalizeMockup(raw: unknown, safeImage: (v: unknown) => ImageRef | null): Mockup | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  const boxes: Record<string, MockBox> = {};
  if (m.boxes && typeof m.boxes === "object") {
    for (const [k, v] of Object.entries(m.boxes as Record<string, unknown>).slice(0, 40)) {
      if (k !== "own" && !/^\d{1,2}$/.test(k)) continue;
      const b = normBox(v);
      if (b) boxes[k] = b;
    }
  }
  const itemColor: Record<string, string> = {};
  if (m.itemColor && typeof m.itemColor === "object") {
    for (const [k, v] of Object.entries(m.itemColor as Record<string, unknown>).slice(0, 40)) {
      if ((k === "own" || /^\d{1,2}$/.test(k)) && typeof v === "string" && HEX.test(v)) itemColor[k] = v.toUpperCase();
    }
  }
  const out: Mockup = {
    on: m.on === true,
    items: typeof m.items === "string" && SAFE_ID.test(m.items) ? m.items : null,
    image: safeImage(m.image),
    boxes,
    fontFrom: typeof m.fontFrom === "string" && SAFE_ID.test(m.fontFrom) ? m.fontFrom : null,
    fontMap: (Array.isArray(m.fontMap) ? m.fontMap : []).slice(0, 40).map((f) => (f === "" ? "" : fontKey(f, ""))),
    font: fontKey(m.font, MOCK_DEFAULT.font),
    colorFrom: typeof m.colorFrom === "string" && SAFE_ID.test(m.colorFrom) ? m.colorFrom : null,
    itemColor,
    color: typeof m.color === "string" && HEX.test(m.color) ? m.color.toUpperCase() : MOCK_DEFAULT.color,
    look: m.look === "engrave" || m.look === "print" ? m.look : "thread",
    mm: clamp(m.mm, MOCK_MM[0], MOCK_MM[1], MOCK_DEFAULT.mm),
  };
  return out.on || out.items || out.image || Object.keys(boxes).length ? out : null;
}

/** Questions whose options can be the items (choice-style questions). */
export const ITEM_TYPES = ["choice", "dropdown", "icons"];
/** Questions a font can be picked with. */
export const FONT_PICK_TYPES = ["choice", "dropdown", "multi"];

export type MockItem = { key: string; label: string; src: ImageRef | null };

/** The items a mock-up can show: each option of the items question (with its artwork as the photo), or the one photo. */
export function mockItems(form: FormModel, mk: Mockup): MockItem[] {
  if (mk.items) {
    const q = form.fields.find((f) => f.id === mk.items);
    if (!q) return [];
    return q.options.map((o, i) => ({ key: String(i), label: o, src: q.config.optMeta?.[i]?.art?.src ?? null })).filter((it) => it.label.trim());
  }
  return mk.image ? [{ key: "own", label: "", src: mk.image }] : [];
}

/** The font an option's button is styled with (its own style, then the question's), if any. */
function buttonFont(form: FormModel, q: FormField, i: number): string {
  const own = q.config.optMeta?.[i]?.style as { font?: unknown } | undefined;
  const qs = form.design.el[q.id] as { font?: unknown } | undefined;
  return fontKey(own?.font, "") || fontKey(qs?.font, "");
}

/** "head" / "body" → the form's actual font keys. */
export function resolveFontKey(form: FormModel, key: string, fonts: Record<string, { head: string; body: string }>): string {
  if (key === "head" || key === "body") { const f = fonts[form.design.theme.font] ?? fonts.clean; return f[key]; }
  return key;
}

/** The answers the preview and the files follow. */
export type MockAnswers = { text: string; item: string | null; font: string | null; color: string | null };

/** Which item, font key (unresolved) and colour a set of answers points to. */
export function mockChoice(form: FormModel, mk: Mockup, a: MockAnswers): { item: MockItem | null; itemIndex: number; font: string; color: string } {
  const items = mockItems(form, mk);
  let item: MockItem | null = null, itemIndex = -1;
  if (mk.items) { itemIndex = items.findIndex((it) => it.label === a.item); item = itemIndex >= 0 ? items[itemIndex] : null; }
  else item = items[0] ?? null;
  let font = mk.font;
  if (mk.fontFrom) {
    const q = form.fields.find((f) => f.id === mk.fontFrom);
    const i = q ? q.options.indexOf(a.font ?? "") : -1;
    if (q && i >= 0) font = mk.fontMap[i] || buttonFont(form, q, i) || mk.font;
  }
  const hex = (a.color ?? "").match(/#[0-9a-fA-F]{6}/)?.[0];
  const fixed = item ? mk.itemColor?.[item.key] : undefined;
  return { item, itemIndex, font, color: fixed ?? (mk.colorFrom && hex ? hex.toUpperCase() : mk.color) };
}

/** The lettering box for an item (its own, else the default). */
export const boxFor = (mk: Mockup, key: string): MockBox => mk.boxes[key] ?? MOCK_DEFAULT_BOX;

/** Every font a mock-up can show, so the form loads them. */
export function mockFontKeys(form: FormModel, mk: Mockup): string[] {
  const keys = new Set<string>([mk.font, ...mk.fontMap.filter(Boolean)]);
  const q = mk.fontFrom ? form.fields.find((f) => f.id === mk.fontFrom) : null;
  if (q) q.options.forEach((_, i) => { const k = buttonFont(form, q, i); if (k) keys.add(k); });
  return [...keys].filter((k) => k in FONT_CATALOG);
}

/** The text questions on a form that have a live mock-up. */
export const mockupFields = (form: FormModel) => form.fields.filter((f) => (f.type === "short" || f.type === "long") && f.config.mockup?.on);
