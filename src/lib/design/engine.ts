/* eslint-disable @typescript-eslint/no-explicit-any */
// Form design engine, ported from the prototype (prototype/index.html, "Design system").
// It turns a form's saved design JSON into scoped CSS. Every value is checked here (numbers clamped,
// enums whitelisted, colours parsed), so the design JSON can come from anywhere and still only
// produce safe CSS. Images are referenced by storage path only, never by arbitrary URL.

import { mockFontKeys, normalizeMockup, type Mockup } from "./mockup";
import { fxCss, normalizeFx, type FxSettings } from "./fx";
import { HOLIDAY_LINERS, isSceneKey, sceneCss, type SceneKey } from "./holiday-art";
import { DEFAULT_ICON_CHOICES, ICONS, MAX_ICON_CHOICES, isIconKey, type IconKey } from "./icons";
import { alphaMul, bestOn, cc, lum, mix, over, rgbOf, shade, readableOn } from "./color";
import { FONT_CATALOG, FONT_GROUPS } from "./fonts";
import { PRICEABLE, normalizePay, normalizePrices, normalizeTickets, type PaySettings, type TicketType } from "../pricing";
import { PARTY_LIMIT, RSVP_DEFAULT_OPTIONS, RSVP_DEFAULT_PARTY_LABEL, normalizeRsvp, type RsvpSettings } from "../rsvp";
import {
  DEFAULT_CONSENT, artCss, artDefaultFor, normalizeArt, normalizeOptionMeta, normalizeSwatches, shadowCss, swatchCss, SWATCH_DEFAULT,
  type ArtSettings, type OptionMeta, type SwatchSettings,
} from "./media";

// ---------------------------------------------------------------- constants
export const FONT_STACKS: Record<string, string> = Object.fromEntries(Object.entries(FONT_CATALOG).map(([k, f]) => [k, f.stack]));
/** One-click font styles: a heading font and a body font. */
export const FONTS: Record<string, { label: string; head: string; body: string; upper?: boolean }> = {
  clean: { label: "Clean", head: "plex", body: "plex" },
  bold: { label: "Bold", head: "bricolage", body: "plex" },
  elegant: { label: "Elegant", head: "playfair", body: "plex" },
  sporty: { label: "Sporty", head: "oswald", body: "plex", upper: true },
  friendly: { label: "Friendly", head: "baloo", body: "baloo" },
  romantic: { label: "Romantic", head: "greatvibes", body: "cormorant" },
  wedding: { label: "Wedding", head: "pinyon", body: "baskerville" },
  classic: { label: "Classic", head: "cinzel", body: "cormorant" },
  chic: { label: "Chic", head: "dmserif", body: "josefin" },
  modern: { label: "Modern", head: "montserrat", body: "montserrat" },
  minimal: { label: "Minimal", head: "josefin", body: "raleway", upper: true },
  retro: { label: "Retro", head: "abril", body: "poppins" },
  poster: { label: "Poster", head: "bebas", body: "montserrat" },
  party: { label: "Party", head: "pacifico", body: "poppins" },
  whimsical: { label: "Whimsical", head: "dancing", body: "quicksand" },
  handwritten: { label: "Handwritten", head: "caveat", body: "quicksand" },
  playful: { label: "Playful", head: "lobster", body: "fredoka" },
  luxury: { label: "Luxury", head: "cinzel", body: "cormorant" },
  varsity: { label: "Varsity", head: "graduate", body: "montserrat", upper: true },
  jersey: { label: "Jersey", head: "alfaslab", body: "poppins" },
};
export const RADII: Record<string, number> = { square: 2, slight: 6, rounded: 12, pill: 999 };
export const SHAPES: [string, string][] = [["square", "Square"], ["slight", "Slightly rounded"], ["rounded", "Rounded"], ["pill", "Pill"]];
export const LAYOUTS: Record<string, string> = { banner: "Banner on top", background: "Full background", side: "Side by side" };
export const SHARED_KINDS = ["button", "input", "choice", "label", "help", "heading", "text"] as const;
export type SharedKind = (typeof SHARED_KINDS)[number];
export const TEXTURES: [string, string][] = [
  ["none", "None"], ["dots", "Dots"], ["grid", "Grid"], ["stripes", "Stripes"], ["cross", "Crosshatch"],
  ["waves", "Waves"], ["stitch", "Stitches"], ["linen", "Linen"], ["checks", "Gingham"], ["grain", "Grain"],
];
export const CHANNELS: Record<string, string> = { sms: "SMS", whatsapp: "WhatsApp", email: "Email" };

export const BLOCKS = {
  short: { name: "Short answer", k: "Aa" },
  long: { name: "Long answer", k: "¶" },
  email: { name: "Email", k: "@" },
  phone: { name: "Phone", k: "#" },
  number: { name: "Number", k: "12" },
  choice: { name: "Choice buttons", k: "◉", opts: true },
  multi: { name: "Multi-select", k: "☑", opts: true },
  rsvp: { name: "RSVP (yes / no / maybe)", k: "✉", opts: true },
  dropdown: { name: "Dropdown", k: "▾", opts: true },
  colors: { name: "Colour swatches", k: "●" },
  icons: { name: "Icon choice", k: "♥" },
  sizes: { name: "Quantity per size", k: "S/M", opts: true },
  tickets: { name: "Tickets", k: "🎟", opts: true },
  date: { name: "Date", k: "D" },
  upload: { name: "File upload", k: "↑" },
  button: { name: "Link button", k: "↗", deco: true },
  heading: { name: "Heading", k: "H", deco: true },
  text: { name: "Text", k: "T", deco: true },
  divider: { name: "Divider", k: "—", deco: true },
  image: { name: "Artwork / image", k: "▣", deco: true },
  page: { name: "Page break", k: "⤓", deco: true },
  submit: { name: "Submit button", k: "✓", deco: true, internal: true },
} as const satisfies Record<string, { name: string; k: string; opts?: boolean; deco?: boolean; internal?: boolean }>;
export type FieldType = keyof typeof BLOCKS;
export const FIELD_TYPES = Object.keys(BLOCKS) as FieldType[];
export const hasOptions = (t: FieldType) => "opts" in BLOCKS[t];
export const isInput = (t: FieldType) => !("deco" in BLOCKS[t]);

export const IMG_DEFAULT = { alt: "", name: "", w: 100, wUnit: "%", h: 240, keep: true, fit: "cover", align: "center", marX: 0, marY: 0, bw: 0, bc: "#000000", br: 12, op: 100, link: "" };
export const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;
/** Storage paths are always "{org uuid}/..." with a short, plain file path. */
export const SAFE_PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9_-]+(\/[A-Za-z0-9_-]+)*\.(webp|png|jpg|jpeg)$/;

// ---------------------------------------------------------------- types
export type ImageRef = { path: string };
export type Theme = { page: string; card: string; text: string; accent: string; accentText: string; radius: string; font: string; layout: string };
export type Style = Record<string, any>;
export type TexLayer = { tex: string; texColor: string; texOp: number; texScale: number };
/** How the theme's event artwork (banner, full background or side image) is shown. */
export type ThemeArt = {
  /** cover: fill the space and crop; contain: show the whole image. */
  fit: "cover" | "contain";
  /** Focal point, 0–100 from the left and from the top: what stays in view when the image is cropped. */
  x: number;
  y: number;
  /** 100–250 (%). */
  zoom: number;
  /** Banner height (also the artwork above the form on phones in the side layout). */
  height: "short" | "standard" | "tall" | "natural";
  /** Banner layout: how far the form card overlaps the artwork, 0–120 px. */
  overlap: number;
  /** Side layout: which side the artwork sits on. */
  side: "left" | "right";
  /** Colour wash over the artwork, 0–90 %. null: the layout's default (35 % on a full background, none otherwise). */
  tint: number | null;
  /** Wash colour; "" uses the page colour. */
  tintColor: string;
  /** Full background: blur, 0–20 px. */
  blur: number;
};
export const THEME_ART_DEFAULT: ThemeArt = { fit: "cover", x: 50, y: 50, zoom: 100, height: "standard", overlap: 48, side: "left", tint: null, tintColor: "", blur: 0 };
export const ART_HEIGHTS: [ThemeArt["height"], string][] = [["short", "Short"], ["standard", "Standard"], ["tall", "Tall"], ["natural", "Image's own shape"]];
const ART_RATIOS: Record<ThemeArt["height"], string> = { short: "4 / 1", standard: "12 / 5", tall: "16 / 9", natural: "auto" };

export function normalizeThemeArt(raw: unknown): ThemeArt {
  const a = obj(raw), D = THEME_ART_DEFAULT;
  const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : d);
  return {
    fit: a.fit === "contain" ? "contain" : "cover",
    x: num(a.x, 0, 100, D.x), y: num(a.y, 0, 100, D.y),
    zoom: num(a.zoom, 100, 250, D.zoom),
    height: (ART_HEIGHTS.some(([k]) => k === a.height) ? a.height : D.height) as ThemeArt["height"],
    overlap: num(a.overlap, 0, 120, D.overlap),
    side: a.side === "right" ? "right" : "left",
    tint: a.tint == null ? null : num(a.tint, 0, 90, 0),
    tintColor: cc(a.tintColor) || "",
    blur: num(a.blur, 0, 20, D.blur),
  };
}

/** CSS variables (set on the form) that place the theme artwork. */
export function themeArtVars(a: ThemeArt, layout: string): Record<string, string> {
  const tint = a.tint ?? (layout === "background" ? 35 : 0);
  return {
    "--art-fit": a.fit, "--art-pos": `${a.x}% ${a.y}%`, "--art-z": String(a.zoom / 100), "--art-ar": ART_RATIOS[a.height],
    "--art-ov": `${a.overlap}px`, "--art-tint": `${tint}%`, "--art-tc": a.tintColor || "var(--p)", "--art-blur": `${a.blur}px`,
  };
}

/** Class names for the theme artwork's settings that CSS variables can't express. */
export function themeArtClass(a: ThemeArt): string {
  return `${a.side === "right" ? " art-right" : ""}${a.height === "natural" ? " art-natural" : ""}${a.blur > 0 ? " art-blur" : ""}`;
}

export type Design = {
  v: 1;
  theme: Theme;
  art: ImageRef | null;
  artLook: ThemeArt;
  palette: string[];
  shared: Record<SharedKind, Style>;
  el: Record<string, Style>;
  page: TexLayer;
  card: TexLayer;
  adv: { progress: boolean; disableUntilValid: boolean };
  /** Logo, illustration or banner shown with the form heading. */
  headArt: ArtSettings | null;
  /** Artwork on the cover page (for example the invitation card). */
  coverArt: ArtSettings | null;
  /** Animated page background (snow, confetti, hearts...). */
  fx: FxSettings;
  /** Illustrated holiday artwork along the top and bottom of the page. */
  scene: SceneKey;
};
export type FieldConfig = {
  display?: "list" | "buttons";
  url?: string;
  img?: typeof IMG_DEFAULT & { src?: ImageRef | null };
  next?: string;
  prev?: string;
  /** Prefill and lock (short, email, phone, number, date): customers see the value but can't change it. */
  locked?: boolean;
  value?: string;
  /** Artwork shown with this question. */
  art?: ArtSettings | null;
  /** Round colour swatches shown beneath this question. */
  swatches?: SwatchSettings | null;
  /** Choice questions: per-option artwork, swatches and styles, in the same order as `options`. */
  optMeta?: OptionMeta[];
  /** RSVP question: the most people one reply can bring, including the guest (1 = don't ask). */
  partyMax?: number;
  /** RSVP question: the guest-count question. */
  partyLabel?: string;
  /** Choice, multi-select, dropdown and size questions: price of each option in cents, in the same order as `options`. */
  prices?: number[];
  /** Tickets question: each ticket type's price, quantity, limit per order and sales end, in the same order as `options`. */
  tickets?: TicketType[];
  /** Icon choice question: the icon for each option (same order as `options`), whether guests can pick several, and icon size. */
  icons?: IconKey[];
  multiple?: boolean;
  iconSize?: "small" | "medium" | "large";
  /** How icons are drawn: raised 3D embroidery (default), flat embroidery, or glossy 3D. */
  iconStyle?: "puff" | "embroidered" | "glossy";
  /** Each icon's own colour (same order as `icons`); empty uses the form's colours. */
  iconColors?: string[];
  /** Short and long answers: the most and fewest characters allowed (unset = the built-in limit / no minimum). */
  maxChars?: number;
  minChars?: number;
  /** Short and long answers with a limit: show the "12/50" counter (default on). */
  showCount?: boolean;
  /** Short and long answers: draw the answer live on a mock-up of the item being personalised. */
  mockup?: Mockup;
};
export type FormField = {
  id: string;
  type: FieldType;
  label: string;
  help: string;
  placeholder: string;
  required: boolean;
  options: string[];
  config: FieldConfig;
};
export type FormMode = "order" | "rsvp";
export type FormSettings = {
  /** An order form (orders go to the production board) or an RSVP form (replies go to the guest list). */
  mode: FormMode;
  notify: { channel: "sms" | "whatsapp" | "email"; consent: boolean; consentText: string };
  rsvp: RsvpSettings;
  /** An opening page shown before the form, with a button that opens it (for example an invitation). */
  cover: CoverSettings;
  /** Paid forms: who pays the platform fee and the refund policy shown before payment. */
  pay: PaySettings;
};
export type CoverSettings = {
  on: boolean; heading: string; text: string; button: string;
  /** How the form appears when the button is pressed: fade in, or the card parts down the middle. */
  effect: "none" | "fade" | "unveil";
  /** A few small twinkles in the accent colour. */
  sparkle: boolean;
  /** A fine frame inside the card, in the accent colour. */
  frame: "none" | "line" | "double";
  /** Metallic foil effect (from the accent colour) on the cover heading. */
  foil: boolean;
  /** Start in a sealed envelope: guests tap the seal and the invitation slides out. */
  envelope: EnvelopeSettings;
};
export type EnvelopeSettings = {
  on: boolean;
  /** Envelope and liner colours; empty means "from the form's colours". */
  color: string;
  liner: string;
  /** What's on the seal: the cover artwork, initials, or nothing. */
  seal: "emblem" | "initials" | "plain";
  initials: string;
  /** Writing on the front, for example "For our honoured guest". */
  front: string;
  /** The line under the envelope, for example "Tap the seal to open". */
  prompt: string;
  /** Shape of the flap: a classic point, a soft curve, or a straight wallet flap. */
  flap: (typeof ENV_FLAPS)[number];
  /** Texture of the envelope paper. */
  paper: (typeof ENV_PAPERS)[number];
  /** Pattern printed on the liner (inside the flap). */
  linerPattern: (typeof ENV_LINERS)[number];
  /** Seal colour; empty means the liner colour. */
  sealColor: string;
  sealShape: (typeof ENV_SEAL_SHAPES)[number];
  /** Colour of the writing on the front; empty means a deep shade of the liner. */
  ink: string;
  size: (typeof ENV_SIZES)[number];
  /** A soft glow of the liner colour behind the envelope. */
  glow: boolean;
};
export const SEALS = ["emblem", "initials", "plain"] as const;
export const ENV_FLAPS = ["pointed", "rounded", "straight"] as const;
export const ENV_PAPERS = ["smooth", "linen", "grain", "dots", "stripes", ...HOLIDAY_LINERS] as const;
export const ENV_LINERS = ["diagonal", "plain", "dots", "checks", "waves", "grid", ...HOLIDAY_LINERS] as const;
export const ENV_SEAL_SHAPES = ["round", "scalloped"] as const;
export const ENV_SIZES = ["small", "medium", "large"] as const;
/** Initials from a title: "Dr. Funmi's Golden Experience" → "DFG". */
export const initialsOf = (t: string) => t.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(the|of|and|a|an|for|to|at|in|on)$/i.test(w)).map((w) => w[0].toUpperCase()).join("").slice(0, 3);
export const COVER_EFFECTS = ["none", "fade", "unveil"] as const;
export const COVER_FRAMES = ["none", "line", "double"] as const;
export const COVER_VARS = ["business", "form_title", "date"] as const;
export const coverDefaults = (mode: FormMode): Pick<CoverSettings, "heading" | "text" | "button"> => mode === "rsvp"
  ? { heading: "You're invited!", text: "Join us for {form_title}.", button: "Accept your invitation" }
  : { heading: "Welcome!", text: "Order ahead for {form_title}.", button: "Start your order" };
export type FormModel = {
  id: string;
  title: string;
  slug: string;
  eventDate: string | null;
  venue: string;
  intro: string;
  thanks: string;
  submitLabel: string;
  settings: FormSettings;
  design: Design;
  fields: FormField[];
};

// ---------------------------------------------------------------- helpers
export const obj = (o: unknown): Record<string, any> => (o && typeof o === "object" && !Array.isArray(o) ? (o as Record<string, any>) : {});
export const num = (v: unknown, min: number, max: number, d: number) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.min(max, Math.max(min, x)) : d;
};
export const en = <T>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
export function safeUrl(u: unknown): string {
  try {
    const x = new URL(String(u || "").trim());
    return ["http:", "https:", "mailto:", "tel:"].includes(x.protocol) ? x.href : "";
  } catch {
    return "";
  }
}
export function merge(...os: unknown[]): Record<string, any> {
  const out: Record<string, any> = {};
  for (const o of os) {
    if (!o || typeof o !== "object") continue;
    for (const k of Object.keys(o)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      const v = (o as Record<string, any>)[k];
      if (v === undefined || v === null) continue;
      if (typeof v === "object" && !Array.isArray(v)) out[k] = merge(obj(out[k]), v);
      else out[k] = v;
    }
  }
  return out;
}
/** Public URL for an image stored in the form-assets bucket, or null if the reference isn't a safe path. */
export function srcOf(ref: unknown, assetBase: string): string | null {
  const p = obj(ref).path;
  return typeof p === "string" && SAFE_PATH.test(p) ? `${assetBase}/${p}` : null;
}
export const assetBaseFor = (supabaseUrl: string) => `${supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/form-assets`;
export const newId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : fallbackUuid());
function fallbackUuid() {
  const h = [...Array(32)].map(() => Math.floor(Math.random() * 16).toString(16)).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "form";

const radiusObj = (v: number) => ({ linked: true, all: v, tl: v, tr: v, br: v, bl: v });
const pad4 = (t: number, r: number, b: number, l: number) => ({ t, r, b, l });
export const fontStack = (k: string, f: FormModel) => {
  const fs = FONTS[f.design.theme.font] || FONTS.clean;
  if (k === "head") k = fs.head;
  else if (k === "body") k = fs.body;
  return FONT_STACKS[k] || FONT_STACKS.plex;
};

// ---------------------------------------------------------------- elements and their defaults
export type El = { sid: string; kind: string; name: string; btn?: string; title?: boolean; intro?: boolean; cover?: boolean; f?: FormField; part?: string; opt?: number };
/** Questions shown as option buttons (each option can have its own artwork, colours and style). */
export const hasChoiceOptions = (t: FieldType) => t === "choice" || t === "multi" || t === "rsvp";
/** The guest-count box under an RSVP question is shown when one reply can bring more than one person. */
export const asksParty = (f: FormField) => f.type === "rsvp" && (f.config.partyMax ?? 1) > 1;
/** Questions that can carry artwork and swatches (not layout blocks). */
export const supportsMedia = (t: FieldType) => isInput(t);

export function elementsOf(form: FormModel): El[] {
  const L: El[] = [
    { sid: "__title", kind: "heading", name: "Form title", title: true },
    { sid: "__intro", kind: "text", name: "Intro text", intro: true },
  ];
  let pages = 0;
  if (form.settings.cover.on) {
    if (form.design.coverArt) L.push({ sid: "__cart", kind: "art", name: "Cover page · artwork", cover: true });
    L.push(
      { sid: "__ctitle", kind: "heading", name: "Cover page · heading", title: true, cover: true },
      { sid: "__ctext", kind: "text", name: "Cover page · message", cover: true },
      { sid: "__cbtn", kind: "button", btn: "cover", name: "Cover page · button", cover: true },
    );
  }
  if (form.design.headArt) L.push({ sid: "__hart", kind: "art", name: "Heading artwork" });
  for (const f of form.fields) {
    const nm = (f.label || BLOCKS[f.type].name).slice(0, 34);
    if (f.config.art) L.push({ sid: f.id + "__art", kind: "art", name: nm + " · artwork", f });
    if (f.config.swatches) L.push({ sid: f.id + "__sw", kind: "swatch", name: nm + " · colour swatches", f });
    switch (f.type) {
      case "submit": L.push({ sid: "__submit", kind: "button", btn: "submit", name: "Submit button" }); break;
      case "page": pages++; break;
      case "heading": L.push({ sid: f.id, kind: "heading", name: "Heading: " + nm, f }); break;
      case "text": L.push({ sid: f.id, kind: "text", name: "Text: " + nm, f }); break;
      case "divider": L.push({ sid: f.id, kind: "divider", name: "Divider", f }); break;
      case "button": L.push({ sid: f.id, kind: "button", btn: "link", name: "Link button: " + nm, f }); break;
      case "image": L.push({ sid: f.id, kind: "image", name: "Artwork: " + ((f.config.img?.alt || f.config.img?.name) || "image").slice(0, 30), f }); break;
      default: {
        // Icon choices are styled like choice buttons (each icon tile is an option).
        const ch = hasChoiceOptions(f.type) || f.type === "icons";
        L.push({ sid: f.id, kind: ch ? "choice" : "input", name: nm + (ch ? " · options" : " · input box"), f, part: "main" });
        L.push({ sid: f.id + "__label", kind: "label", name: nm + " · label", f, part: "label" });
        if (f.help.trim()) L.push({ sid: f.id + "__help", kind: "help", name: nm + " · help text", f, part: "help" });
        if (asksParty(f)) L.push({ sid: f.id + "__party", kind: "input", name: nm + " · guest count box", f, part: "party" });
        if (ch) f.options.forEach((o, i) => {
          if (!o.trim()) return;
          const on = `${nm} · option “${o.slice(0, 20)}”`;
          L.push({ sid: `${f.id}__o${i}`, kind: "choice", name: on, f, part: "opt", opt: i });
          const m = f.config.optMeta?.[i];
          if (m?.art) L.push({ sid: `${f.id}__o${i}__art`, kind: "art", name: on + " · artwork", f, opt: i });
          if (m?.swatches) L.push({ sid: `${f.id}__o${i}__sw`, kind: "swatch", name: on + " · colours", f, opt: i });
        });;
      }
    }
  }
  if (pages) L.push({ sid: "__next", kind: "button", btn: "next", name: "Next buttons" }, { sid: "__prev", kind: "button", btn: "prev", name: "Back buttons" });
  return L;
}

export function elDefault(form: FormModel, el: El): Style {
  const T = form.design.theme, R = RADII[T.radius] ?? 12, up = !!(FONTS[T.font] || {}).upper;
  const card = T.card, txt = T.text, acc = T.accent, dark = lum(over(card, T.page)) < 0.3;
  const base = { font: "body", size: 15, unit: "px", weight: 400, color: txt, align: "left", transform: "none", spacing: 0, lh: 1.5, mar: { t: 0, b: 0 } };
  const bg0 = (c: string) => ({ type: "solid", color: c, opacity: 100, color2: mix(acc, txt, 0.35), angle: 135, gtype: "linear", tex: "dots", texColor: bestOn(acc), texOp: 25, texScale: 14, img: null, imgSize: "cover", imgScale: 100, pos: "center", repeat: "no-repeat" });
  switch (el.kind) {
    case "button": {
      const filled = el.btn === "submit" || el.btn === "next" || el.btn === "cover", prev = el.btn === "prev";
      const bg = bg0(acc);
      if (!filled) bg.opacity = 0;
      return {
        ...base, font: filled ? "head" : "body", size: filled ? 16 : 15, weight: filled ? 700 : 600, color: filled ? T.accentText : txt, align: "center",
        transform: filled && up ? "uppercase" : "none", spacing: filled ? 0.01 : 0, lh: 1.2, width: "auto", w: 240, wUnit: "px", minH: filled ? 50 : 44,
        pad: filled ? pad4(14, 26, 14, 26) : pad4(10, 18, 10, 18), place: el.cover ? "center" : "left", bg,
        border: { style: filled ? "none" : "solid", width: 2, color: prev ? mix(txt, card, 0.7) : acc }, radius: radiusObj(R),
        st: {
          hover: { color: "", bg: filled ? shade(acc, 0.1) : alphaMul(acc, 0.14), border: "" },
          active: { color: "", bg: filled ? shade(acc, 0.2) : alphaMul(acc, 0.24), border: "" },
          focus: { ring: alphaMul(acc, 0.45), ringW: 3, border: "" },
          disabled: { opacity: 45, color: "", bg: "", border: "" },
        },
        shadow: { on: false, x: 0, y: 4, blur: 14, color: "#00000033" }, opacity: 100,
      };
    }
    case "input": {
      const t = el.f ? el.f.type : "short", party = el.part === "party";
      return {
        ...base, lh: 1.4, ph: mix(txt, card, 0.5), width: party ? "custom" : "full", w: party ? 120 : 100, wUnit: party ? "px" : "%", minH: t === "long" ? 96 : 46, pad: pad4(11, 13, 11, 13),
        bg: bg0(mix(card, txt, 0.05)), border: { style: t === "upload" ? "dashed" : "solid", width: 1.5, color: mix(txt, card, 0.75) }, radius: radiusObj(Math.min(R, 12)),
        st: {
          hover: { border: mix(acc, card, 0.35), bg: "" },
          focus: { border: acc, ring: alphaMul(acc, 0.3), ringW: 3 },
          error: { border: "#E5484D", color: dark ? "#FF8A80" : "#C62828" },
          disabled: { bg: mix(card, txt, 0.1), color: mix(txt, card, 0.45), border: "", opacity: 100 },
        },
      };
    }
    case "choice": {
      const bg = bg0(acc);
      bg.opacity = 0;
      return {
        ...base, weight: 500, lh: 1.3, width: "auto", w: 160, wUnit: "px", minH: 0, pad: pad4(10, 16, 10, 16), bg,
        border: { style: "solid", width: 1.5, color: mix(txt, card, 0.72) }, radius: radiusObj(R),
        st: { hover: { border: acc, bg: "", color: "" }, selected: { bg: acc, color: T.accentText, border: acc }, focus: { ring: alphaMul(acc, 0.4), ringW: 3 } },
        shadow: { on: false, x: 0, y: 4, blur: 14, color: "#00000033" }, opacity: 100, gap: 8, layout: "row", place: "left",
      };
    }
    case "label": return { ...base, weight: 600, lh: 1.4 };
    // Help text under a question: small and softer than the label, tucked up under it.
    case "help": return { ...base, size: 13, lh: 1.45, color: mix(txt, card, 0.28), mar: { t: -4, b: 0 } };
    case "heading":
      return el.title
        ? { ...base, align: el.cover ? "center" : "left", font: "head", size: el.cover ? 44 : 40, weight: 700, transform: up ? "uppercase" : "none", spacing: -0.01, lh: 1.08 }
        : { ...base, font: "head", size: 21, weight: 700, transform: up ? "uppercase" : "none", lh: 1.2, mar: { t: 6, b: 0 } };
    case "text": return { ...base, align: el.cover ? "center" : "left", size: el.cover ? 17 : 15, color: mix(txt, card, 0.15) };
    case "divider": return { mar: { t: 0, b: 0 }, border: { style: "solid", width: 1.5, color: mix(txt, card, 0.82) } };
  }
  return base;
}
export function computed(form: FormModel, el: El): Style {
  const shared = (SHARED_KINDS as readonly string[]).includes(el.kind) ? form.design.shared[el.kind as SharedKind] : null;
  // Choice options: all option buttons → this question's options → this one option.
  if (el.part === "opt" && el.f) return merge(elDefault(form, el), shared, form.design.el[el.f.id], el.f.config.optMeta?.[el.opt ?? -1]?.style);
  return merge(elDefault(form, el), shared, form.design.el[el.sid]);
}
/** The style an option inherits before its own overrides (used to show defaults in the editor). */
export function computedQuestionChoice(form: FormModel, el: El): Style {
  if (!el.f) return computed(form, el);
  return merge(elDefault(form, el), form.design.shared.choice, form.design.el[el.f.id]);
}
/** Artwork settings for an artwork element id. */
export function artFor(form: FormModel, sid: string): ArtSettings | null {
  if (sid === "__hart") return form.design.headArt;
  if (sid === "__cart") return form.design.coverArt;
  const m = sid.match(/^(.+?)(?:__o(\d+))?__art$/);
  if (!m) return null;
  const f = form.fields.find((x) => x.id === m[1]);
  if (!f) return null;
  return m[2] != null ? f.config.optMeta?.[Number(m[2])]?.art ?? null : f.config.art ?? null;
}
export function swatchesFor(form: FormModel, sid: string): SwatchSettings | null {
  const m = sid.match(/^(.+?)(?:__o(\d+))?__sw$/);
  if (!m) return null;
  const f = form.fields.find((x) => x.id === m[1]);
  if (!f) return null;
  return m[2] != null ? f.config.optMeta?.[Number(m[2])]?.swatches ?? null : f.config.swatches ?? null;
}
/** The question a preview element belongs to ("abc__label", "abc__o2__art" → "abc"). */
export function baseFieldId(sid: string): string { return sid.replace(/__(label|help|party|art|sw|o\d+(__art|__sw)?)$/, ""); }

// ---------------------------------------------------------------- CSS generation
export function texUrl(id: string, color: unknown, op: unknown, s: unknown): string | null {
  const c = cc(color) || "#000000", col = c.slice(0, 7), o = +((num(op, 0, 100, 25) / 100) * rgbOf(c).a).toFixed(3), S = num(s, 4, 80, 14), sw = +Math.max(1, S / 12).toFixed(2);
  const st = `stroke='${col}' stroke-opacity='${o}' fill='none'`;
  let b: string;
  switch (id) {
    case "dots": b = `<circle cx='${S / 2}' cy='${S / 2}' r='${(S / 7).toFixed(2)}' fill='${col}' fill-opacity='${o}'/>`; break;
    case "grid": b = `<path d='M${S} 0V${S}H0' ${st} stroke-width='${sw}'/>`; break;
    case "stripes": b = `<path d='M-1 ${S + 1}L${S + 1} -1M${-S / 2} ${S / 2}L${S / 2} ${-S / 2}M${S / 2} ${S * 1.5}L${S * 1.5} ${S / 2}' ${st} stroke-width='${sw * 1.6}'/>`; break;
    case "cross": b = `<path d='M0 0L${S} ${S}M${S} 0L0 ${S}' ${st} stroke-width='${sw}'/>`; break;
    case "waves": b = `<path d='M0 ${S / 2}Q${S / 4} ${S / 4} ${S / 2} ${S / 2}T${S} ${S / 2}' ${st} stroke-width='${sw * 1.3}'/>`; break;
    case "stitch": b = `<path d='M${S * 0.06} ${S * 0.27}H${S * 0.44}M${S * 0.56} ${S * 0.77}H${S * 0.94}' ${st} stroke-width='${sw * 1.6}' stroke-linecap='round'/>`; break;
    case "linen": b = `<path d='M0 ${S / 3}H${S}M0 ${(S * 2) / 3}H${S}M${S / 3} 0V${S}M${(S * 2) / 3} 0V${S}' ${st} stroke-width='${sw * 0.8}'/>`; break;
    case "checks": b = `<rect width='${S / 2}' height='${S}' fill='${col}' fill-opacity='${o * 0.55}'/><rect width='${S}' height='${S / 2}' fill='${col}' fill-opacity='${o * 0.55}'/>`; break;
    case "grain": {
      const r = rgbOf(col);
      b = `<filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${(r.r / 255).toFixed(3)} 0 0 0 0 ${(r.g / 255).toFixed(3)} 0 0 0 0 ${(r.b / 255).toFixed(3)} 0 0 0 ${(o * 1.8).toFixed(3)} 0'/></filter><rect width='100%' height='100%' filter='url(%23g)'/>`;
      break;
    }
    default: return null;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${S}' height='${S}' viewBox='0 0 ${S} ${S}'>${b}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%2523/g, "%23")}")`;
}
const D = (o: Record<string, unknown>) => Object.entries(o).filter(([, v]) => v != null && v !== "").map(([k, v]) => k + ":" + v).join(";");
function sizeCss(s: Style) {
  const u = en(s.unit, ["px", "rem", "em"], "px"), v = num(s.size, u === "px" ? 8 : 0.5, u === "px" ? 120 : 8, 16);
  if (u === "px" && v > 24) {
    const lo = Math.max(22, Math.round(v * 0.7));
    return `clamp(${lo}px,${(v / 6.2).toFixed(2)}cqi,${v}px)`;
  }
  return v + u;
}
function textCss(s: Style, form: FormModel) {
  return D({
    "font-family": fontStack(String(s.font), form), "font-size": sizeCss(s), "font-weight": en(+s.weight, [300, 400, 500, 600, 700, 800], 400),
    color: cc(s.color), "text-align": en(s.align, ["left", "center", "right"], "left"), "text-transform": en(s.transform, ["none", "uppercase", "lowercase", "capitalize"], "none"),
    "letter-spacing": num(s.spacing, -0.1, 0.5, 0) + "em", "line-height": num(s.lh, 0.8, 3, 1.5),
  });
}
const dim = (v: unknown, u: unknown) => (u === "%" ? num(v, 1, 100, 100) + "%" : num(v, 1, 2000, 200) + "px");
const padCss = (p: unknown) => { const q = obj(p); return [q.t, q.r, q.b, q.l].map((v) => num(v, 0, 80, 0) + "px").join(" "); };
function radiusCss(r: unknown) {
  const q = obj(r);
  if (q.linked !== false) return num(q.all, 0, 999, 0) + "px";
  return [q.tl, q.tr, q.br, q.bl].map((v) => num(v, 0, 999, 0) + "px").join(" ");
}
function borderCss(b: unknown) {
  const q = obj(b), st = en(q.style, ["none", "solid", "dashed", "dotted"], "solid");
  return st === "none" ? "border-style:none" : D({ "border-width": num(q.width, 0, 12, 1) + "px", "border-style": st, "border-color": cc(q.color) || "transparent" });
}
function bgCss(bgIn: unknown, assetBase: string) {
  const bg = obj(bgIn), type = en(bg.type, ["solid", "gradient", "texture", "image"], "solid"), op = num(bg.opacity, 0, 100, 100) / 100;
  const c1 = alphaMul(bg.color, op) || "transparent";
  if (type === "gradient") {
    const c2 = alphaMul(bg.color2, op) || c1;
    return "background:" + (bg.gtype === "radial" ? `radial-gradient(circle at center,${c1},${c2})` : `linear-gradient(${num(bg.angle, 0, 360, 135)}deg,${c1},${c2})`);
  }
  if (type === "texture") {
    const u = texUrl(en(bg.tex, TEXTURES.map((t) => t[0]), "dots"), bg.texColor, bg.texOp, bg.texScale), sc = num(bg.texScale, 4, 80, 14);
    return D({ "background-color": c1, "background-image": u, "background-size": u ? sc + "px " + sc + "px" : null, "background-repeat": "repeat" });
  }
  if (type === "image") {
    const src = srcOf(bg.img, assetBase);
    if (src) {
      const base = alphaMul(bg.color, 1) || "#FFFFFF", ov = alphaMul(bg.color, 1 - op) || "transparent";
      const size = bg.imgSize === "custom" ? num(bg.imgScale, 5, 400, 100) + "%" : en(bg.imgSize, ["cover", "contain", "auto"], "cover");
      const pos = en(bg.pos, ["center", "top", "bottom", "left", "right", "top left", "top right", "bottom left", "bottom right"], "center");
      return `background-color:${base};background-image:linear-gradient(${ov},${ov}),url("${src}");background-size:auto,${size};background-position:center,${pos};background-repeat:no-repeat,${en(bg.repeat, ["no-repeat", "repeat", "repeat-x", "repeat-y"], "no-repeat")}`;
    }
  }
  return "background:" + c1;
}
function ringCss(f: Style) {
  const ring = cc(f.ring);
  return ring ? `outline:none;box-shadow:0 0 0 ${num(f.ringW, 1, 10, 3)}px ${ring}` : "outline:2px solid currentColor;outline-offset:2px";
}
function texLayer(t: unknown) {
  const q = obj(t);
  if (!q.tex || q.tex === "none") return "";
  const u = texUrl(String(q.tex), q.texColor, q.texOp, q.texScale);
  if (!u) return "";
  const sc = num(q.texScale, 4, 80, 14);
  return `background-image:${u};background-size:${sc}px ${sc}px`;
}
const ALIGN: Record<string, string> = { left: "flex-start", center: "center", right: "flex-end" };

function elCss(W: string, el: El, s: Style, form: FormModel, assetBase: string): string {
  const id = el.sid;
  if (!SAFE_ID.test(id)) return "";
  const X = `${W} [data-sid="${id}"]`, st = obj(s.st);
  let o = "";
  const mar = `margin-top:${num(obj(s.mar).t, -40, 200, 0)}px;margin-bottom:${num(obj(s.mar).b, -40, 200, 0)}px`;
  const stateD = (x: unknown) => D({ color: cc(obj(x).color), background: cc(obj(x).bg), "border-color": cc(obj(x).border) });
  switch (el.kind) {
    case "button": {
      const wm = en(s.width, ["auto", "full", "custom"], "auto"), nav = el.btn !== "link", pl = en(s.place, ["left", "center", "right"], "left");
      let w: string;
      if (wm === "full") w = nav ? "flex:1 1 0;width:auto" : "align-self:stretch;width:100%";
      else {
        w = wm === "custom" ? `width:${dim(s.w, s.wUnit)}` : "width:auto";
        if (el.btn !== "prev") w += ";" + (nav ? { left: "margin-right:auto", center: "margin-inline:auto", right: "margin-left:auto" }[pl] : "align-self:" + ALIGN[pl]);
      }
      o += `${X}{${textCss(s, form)};justify-content:${ALIGN[en(s.align, ["left", "center", "right"], "center")]};${w};min-height:${num(s.minH, 0, 200, 44)}px;padding:${padCss(s.pad)};${mar};${bgCss(s.bg, assetBase)};${borderCss(s.border)};border-radius:${radiusCss(s.radius)}}`;
      o += `${X}{box-shadow:${shadowCss(s.shadow)};opacity:${num(s.opacity, 0, 100, 100) / 100}}`;
      o += `${X}:hover:not(:disabled),${X}.fs-hover{${stateD(st.hover)}}`;
      o += `${X}:active:not(:disabled),${X}.fs-active{${stateD(st.active)};transform:translateY(1px)}`;
      const f = obj(st.focus);
      o += `${X}:focus-visible,${X}.fs-focus{${ringCss(f)}${cc(f.border) ? ";border-color:" + cc(f.border) : ""}}`;
      const d = obj(st.disabled);
      o += `${X}:disabled,${X}.fs-disabled{opacity:${num(d.opacity, 10, 100, 45) / 100};cursor:not-allowed;${stateD(d)}}`;
      break;
    }
    case "input": {
      const I = `${X} .qf-in,${X} .qf-upload`, wm = en(s.width, ["auto", "full", "custom"], "full");
      const w = wm === "full" ? "width:100%" : wm === "custom" ? `width:${dim(s.w, s.wUnit)};max-width:100%` : "width:auto;max-width:100%";
      o += `${I}{${textCss(s, form)};${w};min-height:${num(s.minH, 0, 400, 46)}px;padding:${padCss(s.pad)};${bgCss(s.bg, assetBase)};${borderCss(s.border)};border-radius:${radiusCss(s.radius)}}`;
      o += `${X}{${mar}}`;
      if (cc(s.ph)) o += `${X} .qf-in::placeholder{color:${cc(s.ph)};opacity:1}`;
      const hv = obj(st.hover);
      o += `${X} .qf-in:hover:not(:disabled):not(:focus),${X} .qf-upload:hover,${X}.fs-hover .qf-in,${X}.fs-hover .qf-upload{${D({ "border-color": cc(hv.border), background: cc(hv.bg) })}}`;
      const f = obj(st.focus);
      o += `${X} .qf-in:focus,${X}.fs-focus .qf-in,${X}.fs-focus .qf-upload{${ringCss(f)}${cc(f.border) ? ";border-color:" + cc(f.border) : ""}}`;
      const er = obj(st.error);
      o += `${X}.invalid .qf-in,${X}.invalid .qf-upload,${X}.fs-error .qf-in,${X}.fs-error .qf-upload{${D({ "border-color": cc(er.border) })}}${X} .qf-ferr{${D({ color: cc(er.color) })}}`;
      const d = obj(st.disabled);
      o += `${X} .qf-in:disabled,${X}.fs-disabled .qf-in{${D({ background: cc(d.bg), color: cc(d.color), "border-color": cc(d.border) })};opacity:${num(d.opacity, 10, 100, 100) / 100}}`;
      break;
    }
    case "choice": {
      if (el.part === "opt") return optCss(W, el, s, form, assetBase);
      const O = `${X} .qf-opt>span,${X} .qf-li`, wm = en(s.width, ["auto", "full", "custom"], "auto");
      const col = en(s.layout, ["row", "column"], "row") === "column" || el.f?.config.display === "list";
      o += `${X} .qf-opts{gap:${num(s.gap, 0, 64, 8)}px;flex-direction:${col ? "column" : "row"};${col ? `align-items:${ALIGN[en(s.place, ["left", "center", "right"], "left")]}` : `justify-content:${ALIGN[en(s.place, ["left", "center", "right"], "left")]}`}}`;
      o += `${O}{box-shadow:${shadowCss(s.shadow)};opacity:${num(s.opacity, 0, 100, 100) / 100}}`;
      o += `${O}{${textCss(s, form)};min-height:${num(s.minH, 0, 200, 0)}px;padding:${padCss(s.pad)};${bgCss(s.bg, assetBase)};${borderCss(s.border)};border-radius:${radiusCss(s.radius)}}`;
      o += `${X}{${mar}}`;
      if (wm === "full") o += `${X} .qf-opt{flex:1 1 100%}${X} .qf-opt>span{width:100%}`;
      else if (wm === "custom") o += `${X} .qf-opt>span,${X} .qf-li{width:${dim(s.w, s.wUnit)};max-width:100%}`;
      o += `${X} .qf-opt>span{justify-content:${ALIGN[en(s.align, ["left", "center", "right"], "left")]}}`;
      o += `${X} .qf-opt:hover>span,${X} .qf-li:hover,${X}.fs-hover .qf-opt>span,${X}.fs-hover .qf-li{${stateD(st.hover)}}`;
      const sel = obj(st.selected);
      o += `${X} .qf-opt input:checked+span,${X} .qf-li:has(input:checked),${X}.fs-selected .qf-opt:first-child>span,${X}.fs-selected .qf-li:first-child{${stateD(sel)}}`;
      if (cc(sel.bg)) o += `${X} .qf-li input{accent-color:${cc(sel.bg)}}`;
      o += `${X} .qf-opt input:focus-visible+span,${X} .qf-li:has(input:focus-visible),${X}.fs-focus .qf-opt:first-child>span,${X}.fs-focus .qf-li:first-child{${ringCss(obj(st.focus))}}`;
      break;
    }
    case "label": case "help": case "heading": case "text":
      o += `${X}{${textCss(s, form)};${mar}}`;
      break;
    case "divider": {
      const b = obj(s.border), bs = en(b.style, ["none", "solid", "dashed", "dotted"], "solid");
      o += `${X}{border:0;border-top:${bs === "none" ? "0" : num(b.width, 0, 12, 1.5) + "px " + bs + " " + (cc(b.color) || "transparent")};${mar}}`;
      break;
    }
    case "art": { const a = artFor(form, el.sid); if (a) o += artCss(W, el.sid, a); break; }
    case "swatch": { const sw = swatchesFor(form, el.sid); if (sw) o += swatchCss(W, el.sid, sw); break; }
    case "image": {
      const g = merge(IMG_DEFAULT, el.f?.config.img), keep = g.keep !== false;
      o += `${X}{justify-content:${ALIGN[en(g.align, ["left", "center", "right"], "center")]};padding:0 ${num(g.marX, 0, 200, 0)}px;margin:${num(g.marY, 0, 200, 0)}px 0}`;
      o += `${X} .qf-img-in{width:${dim(g.w, g.wUnit)}}`;
      o += `${X} img{height:${keep ? "auto" : num(g.h, 10, 2000, 240) + "px"};object-fit:${keep ? "contain" : en(g.fit, ["contain", "cover", "fill"], "cover")};border:${num(g.bw, 0, 20, 0)}px solid ${cc(g.bc) || "transparent"};border-radius:${num(g.br, 0, 999, 0)}px;opacity:${num(g.op, 0, 100, 100) / 100}}`;
      break;
    }
  }
  return o;
}

/** CSS for one option of a choice question (only its own overrides differ from the question's options). */
function optCss(W: string, el: El, s: Style, form: FormModel, assetBase: string): string {
  if (!SAFE_ID.test(el.sid)) return "";
  const B = `${W} .qf-opt[data-sid="${el.sid}"]`, Li = `${W} .qf-li[data-sid="${el.sid}"]`;
  const O = `${B}>span,${Li}`, st = obj(s.st);
  const stateD = (x: unknown) => D({ color: cc(obj(x).color), background: cc(obj(x).bg), "border-color": cc(obj(x).border) });
  const wm = en(s.width, ["auto", "full", "custom"], "auto");
  let o = `${O}{${textCss(s, form)};min-height:${num(s.minH, 0, 200, 0)}px;padding:${padCss(s.pad)};${bgCss(s.bg, assetBase)};${borderCss(s.border)};border-radius:${radiusCss(s.radius)};box-shadow:${shadowCss(s.shadow)};opacity:${num(s.opacity, 0, 100, 100) / 100};justify-content:${ALIGN[en(s.align, ["left", "center", "right"], "left")]}}`;
  if (wm === "full") o += `${B}{flex:1 1 100%}${B}>span{width:100%}`;
  else if (wm === "custom") o += `${O}{width:${dim(s.w, s.wUnit)};max-width:100%}`;
  o += `${B}:hover>span,${Li}:hover,${B}.fs-hover>span,${Li}.fs-hover{${stateD(st.hover)}}`;
  o += `${B} input:checked+span,${Li}:has(input:checked),${B}.fs-selected>span,${Li}.fs-selected{${stateD(st.selected)}}`;
  o += `${B} input:focus-visible+span,${Li}:has(input:focus-visible),${B}.fs-focus>span,${Li}.fs-focus{${ringCss(obj(st.focus))}}`;
  return o;
}

/** Scoped CSS for one form. The scope is the form's id, so two forms on one page never clash. */
export function designCss(form: FormModel, assetBase: string): string {
  if (!SAFE_ID.test(form.id)) return "";
  const W = `.qf-wrap[data-qf="${form.id}"]`;
  let out = "";
  const pt = texLayer(form.design.page), ct = texLayer(form.design.card);
  if (pt) out += `${W}{${pt}}`;
  if (ct) out += `${W} .qf-card,${W} .qf-cover-door,${W} .qf-env-card{${ct}}`;
  out += sceneCss(W, form.design.scene ?? "none");
  out += fxCss(W, form.design.fx);
  for (const el of elementsOf(form)) {
    // Options without their own overrides inherit the question's option CSS, so skip them.
    if (el.part === "opt" && !Object.keys(el.f?.config.optMeta?.[el.opt ?? -1]?.style ?? {}).length) continue;
    out += elCss(W, el, ["image", "art", "swatch"].includes(el.kind) ? {} : computed(form, el), form, assetBase);
  }
  // Defence in depth: CSS can never close the <style> element it is placed in.
  return out.replace(/<\//g, "<\\/");
}

/** CSS custom properties for the theme, as a React style object. */
export function themeVars(t: Theme): Record<string, string> {
  const f = FONTS[t.font] || FONTS.clean;
  return {
    "--p": cc(t.page) || "#2B2F4A", "--c": cc(t.card) || "#FFFFFF", "--t": cc(t.text) || "#1A1D2E", "--a": cc(t.accent) || "#3346D3",
    "--at": cc(t.accentText) || "#FFFFFF", "--r": `${RADII[t.radius] ?? 12}px`, "--hf": FONT_STACKS[f.head], "--bf": FONT_STACKS[f.body],
    "--pt": bestOn(over(t.page, "#FFFFFF")),
    // The accent used as text on the card (prices): kept readable whatever accent the business picks.
    "--ax": readableOn(cc(t.accent) || "#3346D3", over(cc(t.card) || "#FFFFFF", "#FFFFFF")),
  };
}

// ---------------------------------------------------------------- normalising stored data
export const DEFAULT_THEME: Theme = { page: "#2B2F4A", card: "#FFFFFF", text: "#1A1D2E", accent: "#3346D3", accentText: "#FFFFFF", radius: "rounded", font: "clean", layout: "banner" };

export function normalizeDesign(raw: unknown): Design {
  const d = obj(raw), T = obj(d.theme);
  const theme: Theme = {
    page: cc(T.page) || DEFAULT_THEME.page,
    card: cc(T.card) || DEFAULT_THEME.card,
    text: cc(T.text) || DEFAULT_THEME.text,
    accent: cc(T.accent) || DEFAULT_THEME.accent,
    accentText: "",
    radius: T.radius in RADII ? T.radius : "rounded",
    font: FONTS[T.font] ? T.font : "clean",
    layout: LAYOUTS[T.layout] ? T.layout : "banner",
  };
  theme.accentText = cc(T.accentText) || bestOn(theme.accent);
  const shared = {} as Record<SharedKind, Style>;
  for (const k of SHARED_KINDS) shared[k] = obj(obj(d.shared)[k]);
  const el: Record<string, Style> = {};
  for (const [k, v] of Object.entries(obj(d.el))) if (SAFE_ID.test(k) && !["__proto__", "constructor", "prototype"].includes(k)) el[k] = obj(v);
  const art = obj(d.art).path && SAFE_PATH.test(obj(d.art).path) ? { path: String(obj(d.art).path) } : null;
  return {
    v: 1,
    theme,
    art,
    artLook: normalizeThemeArt(d.artLook),
    palette: Array.isArray(d.palette) ? d.palette.map(cc).filter((x): x is string => !!x).slice(0, 6) : [],
    shared,
    el,
    page: { tex: "none", texColor: "#FFFFFF", texOp: 12, texScale: 18, ...obj(d.page) },
    card: { tex: "none", texColor: theme.text, texOp: 6, texScale: 14, ...obj(d.card) },
    adv: { progress: obj(d.adv).progress !== false, disableUntilValid: obj(d.adv).disableUntilValid === true },
    headArt: normalizeArt(d.headArt, artDefaultFor("head")),
    coverArt: normalizeArt(d.coverArt, artDefaultFor("cover")),
    fx: normalizeFx(d.fx),
    scene: isSceneKey(d.scene) ? d.scene : "none",
  };
}

/** The most characters a short or long answer can ever have. */
export const CHAR_CAP = { short: 500, long: 5000 } as const;
/** A short or long answer's character limits, as guests get them. */
export function charLimits(f: Pick<FormField, "type" | "config">): { min: number; max: number; set: boolean } {
  const cap = f.type === "long" ? CHAR_CAP.long : CHAR_CAP.short;
  const max = f.config.maxChars ? Math.min(f.config.maxChars, cap) : cap, min = Math.min(f.config.minChars ?? 0, max);
  return { min, max, set: !!(f.config.maxChars || f.config.minChars) };
}

export function normalizeField(raw: unknown): FormField | null {
  const f = obj(raw);
  if (!FIELD_TYPES.includes(f.type)) return null;
  const type = f.type as FieldType;
  const config = { ...obj(f.config) } as FieldConfig;
  if (type === "image") config.img = { ...IMG_DEFAULT, ...obj(config.img) } as FieldConfig["img"];
  if (type === "page") { config.next = String(config.next || "Next"); config.prev = String(config.prev || "Back"); }
  let options = Array.isArray(f.options) ? f.options.map(String) : [];
  if (type === "rsvp") {
    // Always [yes, no, maybe]: yes and no need wording; an empty maybe hides that answer.
    options = [0, 1, 2].map((i) => (options[i] ?? (i === 2 ? "" : RSVP_DEFAULT_OPTIONS[i])).slice(0, 200));
    if (!options[0].trim()) options[0] = RSVP_DEFAULT_OPTIONS[0];
    if (!options[1].trim()) options[1] = RSVP_DEFAULT_OPTIONS[1];
    config.partyMax = Math.round(num(config.partyMax, 1, PARTY_LIMIT, 1));
    config.partyLabel = typeof config.partyLabel === "string" && config.partyLabel.trim() ? config.partyLabel.slice(0, 120) : RSVP_DEFAULT_PARTY_LABEL;
    delete config.display;
  } else { delete config.partyMax; delete config.partyLabel; }
  if (type === "icons") {
    // Each choice is an icon and a label (the label is the answer); 1 to 12 choices.
    const keys = (Array.isArray(config.icons) ? config.icons : []).slice(0, MAX_ICON_CHOICES);
    if (!keys.length) { keys.push(...DEFAULT_ICON_CHOICES); options = DEFAULT_ICON_CHOICES.map((k) => ICONS[k].name); }
    config.icons = keys.map((k, i) => (isIconKey(k) ? k : DEFAULT_ICON_CHOICES[i % 3]));
    options = config.icons.map((k, i) => (String(options[i] ?? "").trim() || ICONS[k].name).slice(0, 60));
    // Answers must be different from each other.
    options = options.map((o, i) => (options.indexOf(o) < i ? `${o} ${i + 1}` : o));
    config.multiple = config.multiple === true;
    config.iconSize = config.iconSize === "small" || config.iconSize === "large" ? config.iconSize : "medium";
    config.iconStyle = config.iconStyle === "embroidered" || config.iconStyle === "glossy" ? config.iconStyle : "puff";
    const cols = Array.isArray(config.iconColors) ? config.iconColors : [];
    config.iconColors = config.icons.map((_, i) => cc(cols[i]) ?? "");
    if (config.iconColors.every((c) => !c)) delete config.iconColors;
  } else { delete config.icons; delete config.multiple; delete config.iconSize; delete config.iconStyle; delete config.iconColors; }
  if (type === "short" || type === "long") {
    const cap = CHAR_CAP[type], int = (v: unknown, lo: number) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n >= lo ? Math.min(n, cap) : undefined; };
    const max = int(config.maxChars, 1), min = int(config.minChars, 1);
    if (max) config.maxChars = max; else delete config.maxChars;
    if (min) config.minChars = max ? Math.min(min, max) : min; else delete config.minChars;
    if (config.showCount === false && (max || min)) config.showCount = false; else delete config.showCount;
    const mk = normalizeMockup(config.mockup, (v) => { const p = obj(v).path; return typeof p === "string" && SAFE_PATH.test(p) ? { path: p } : null; });
    if (mk) config.mockup = mk; else delete config.mockup;
  } else { delete config.maxChars; delete config.minChars; delete config.showCount; delete config.mockup; }
  if (isInput(type)) {
    const art = normalizeArt(config.art, artDefaultFor("field")), sw = normalizeSwatches(config.swatches);
    if (art) config.art = art; else delete config.art;
    if (sw) config.swatches = sw; else delete config.swatches;
    // A colour-swatch question always has swatches, and the pick is its answer (required is the question's own setting).
    if (type === "colors") config.swatches = { ...(sw ?? structuredClone(SWATCH_DEFAULT)), selectable: true, required: false };
  } else { delete config.art; delete config.swatches; }
  // Prices: whole cents only, one per option; ticket types always line up with the ticket names.
  const prices = PRICEABLE.has(type) ? normalizePrices(config.prices, options.length) : undefined;
  if (prices) config.prices = prices; else delete config.prices;
  if (type === "tickets") config.tickets = normalizeTickets(config.tickets, options.length); else delete config.tickets;
  if (hasChoiceOptions(type) && Array.isArray(config.optMeta)) config.optMeta = normalizeOptionMeta(config.optMeta, options.length);
  else delete config.optMeta;
  return {
    id: typeof f.id === "string" && SAFE_ID.test(f.id) ? f.id : newId(),
    type,
    label: String(f.label ?? ""),
    help: String(f.help ?? ""),
    placeholder: String(f.placeholder ?? ""),
    required: type === "rsvp" || f.required === true,
    options,
    config,
  };
}

export function normalizeFields(raw: unknown): FormField[] {
  const list = (Array.isArray(raw) ? raw : []).map(normalizeField).filter((f): f is FormField => !!f);
  const seen = new Set<string>();
  let hasSubmit = false;
  const out = list.filter((f) => {
    if (seen.has(f.id)) return false;
    seen.add(f.id);
    if (f.type !== "submit") return true;
    if (hasSubmit) return false;
    hasSubmit = true;
    return true;
  });
  if (!hasSubmit) out.push(blankField("submit"));
  return out;
}

export function normalizeSettings(raw: unknown): FormSettings {
  const n = obj(obj(raw).notify);
  const text = typeof n.consentText === "string" && n.consentText.trim() ? n.consentText.slice(0, 300) : DEFAULT_CONSENT;
  const mode: FormMode = obj(raw).mode === "rsvp" ? "rsvp" : "order";
  const c = obj(obj(raw).cover), cd = coverDefaults(mode);
  const txt = (v: unknown, max: number, d: string) => (typeof v === "string" && v.trim() ? v.slice(0, max) : d);
  return {
    mode,
    cover: {
      on: c.on === true, heading: txt(c.heading, 120, cd.heading), text: typeof c.text === "string" ? c.text.slice(0, 1000) : cd.text, button: txt(c.button, 60, cd.button),
      effect: en(c.effect, COVER_EFFECTS, "fade"), sparkle: c.sparkle === true, frame: en(c.frame, COVER_FRAMES, "none"), foil: c.foil === true,
      envelope: normalizeEnvelope(c.envelope),
    },
    notify: { channel: en(n.channel, ["sms", "whatsapp", "email"] as const, "sms"), consent: n.consent !== false, consentText: text },
    rsvp: normalizeRsvp(obj(raw).rsvp),
    pay: normalizePay(obj(raw).pay),
  };
}

function normalizeEnvelope(raw: unknown): EnvelopeSettings {
  const e = obj(raw);
  return {
    on: e.on === true, color: cc(e.color) || "", liner: cc(e.liner) || "", seal: en(e.seal, SEALS, "emblem"),
    initials: typeof e.initials === "string" ? e.initials.replace(/[^\p{L}\p{N}&.]/gu, "").slice(0, 3) : "",
    front: typeof e.front === "string" ? e.front.slice(0, 80) : "",
    prompt: typeof e.prompt === "string" && e.prompt.trim() ? e.prompt.slice(0, 60) : "Tap the seal to open",
    flap: en(e.flap, ENV_FLAPS, "pointed"), paper: en(e.paper, ENV_PAPERS, "smooth"), linerPattern: en(e.linerPattern, ENV_LINERS, "diagonal"),
    sealColor: cc(e.sealColor) || "", sealShape: en(e.sealShape, ENV_SEAL_SHAPES, "round"), ink: cc(e.ink) || "",
    size: en(e.size, ENV_SIZES, "medium"), glow: e.glow === true,
  };
}

/** Ready-made envelope styles: one click sets colours, paper, liner, flap and seal. */
export const ENVELOPE_STYLES: { key: string; name: string; holiday?: boolean; set: Partial<EnvelopeSettings> }[] = [
  { key: "ivory", name: "Ivory and gold", set: { color: "#F1E8D4", liner: "#B8913A", sealColor: "", ink: "", paper: "linen", linerPattern: "diagonal", flap: "pointed", sealShape: "round" } },
  { key: "kraft", name: "Kraft and wax", set: { color: "#C49A6C", liner: "#5E4128", sealColor: "#8E2A2A", ink: "#3B2A1A", paper: "grain", linerPattern: "checks", flap: "straight", sealShape: "scalloped" } },
  { key: "midnight", name: "Midnight and silver", set: { color: "#1E2440", liner: "#C3C9D4", sealColor: "", ink: "#DDE2EA", paper: "smooth", linerPattern: "dots", flap: "pointed", sealShape: "round" } },
  { key: "blush", name: "Blush and rose gold", set: { color: "#F4D9DC", liner: "#B9786A", sealColor: "", ink: "#7A4A40", paper: "dots", linerPattern: "waves", flap: "rounded", sealShape: "scalloped" } },
  { key: "garden", name: "Garden green", set: { color: "#E3EDDC", liner: "#3F6B45", sealColor: "#C9A227", ink: "#2C4A31", paper: "linen", linerPattern: "grid", flap: "rounded", sealShape: "round" } },
  { key: "modern", name: "Modern black and white", set: { color: "#FAFAFA", liner: "#111111", sealColor: "", ink: "#111111", paper: "smooth", linerPattern: "plain", flap: "straight", sealShape: "round" } },
  { key: "party", name: "Party pop", set: { color: "#FFD23F", liner: "#E2367F", sealColor: "#7A2BD9", ink: "#5A1840", paper: "stripes", linerPattern: "dots", flap: "rounded", sealShape: "scalloped" } },
  { key: "sky", name: "Something blue", set: { color: "#DCE7F5", liner: "#2F4F8F", sealColor: "", ink: "#24406F", paper: "smooth", linerPattern: "waves", flap: "pointed", sealShape: "round" } },
  // Holiday envelopes (keys match the holiday themes, which apply them)
  { key: "christmas", name: "Christmas", holiday: true, set: { color: "#B71C2B", liner: "#1F6B3A", sealColor: "#D4AF37", ink: "#FFF4E0", paper: "snowflakes", linerPattern: "holly", flap: "pointed", sealShape: "scalloped" } },
  { key: "winter", name: "Winter wonderland", holiday: true, set: { color: "#EAF3FC", liner: "#2D67BC", sealColor: "#9CC3EE", ink: "#1D3B5C", paper: "snowflakes", linerPattern: "snowflakes", flap: "pointed", sealShape: "round" } },
  { key: "hanukkah", name: "Hanukkah", holiday: true, set: { color: "#1B3E86", liner: "#C3CCDA", sealColor: "#E8EDF5", ink: "#E8EDF5", paper: "stars", linerPattern: "stars", flap: "pointed", sealShape: "round" } },
  { key: "kwanzaa", name: "Kwanzaa", holiday: true, set: { color: "#1A1A1A", liner: "#1E7B34", sealColor: "#B3261E", ink: "#F5C542", paper: "confetti", linerPattern: "confetti", flap: "straight", sealShape: "round" } },
  { key: "new-year", name: "New Year's Eve", holiday: true, set: { color: "#16161D", liner: "#C9A227", sealColor: "#E7C25B", ink: "#E7C25B", paper: "confetti", linerPattern: "confetti", flap: "pointed", sealShape: "scalloped" } },
  { key: "lunar-new-year", name: "Lunar New Year", holiday: true, set: { color: "#C8102E", liner: "#D4AF37", sealColor: "#F5C542", ink: "#FFE9A8", paper: "lanterns", linerPattern: "lanterns", flap: "rounded", sealShape: "round" } },
  { key: "valentines", name: "Valentine's Day", holiday: true, set: { color: "#F9D5DE", liner: "#D6336C", sealColor: "#B3123F", ink: "#7A1235", paper: "hearts", linerPattern: "hearts", flap: "rounded", sealShape: "scalloped" } },
  { key: "st-patricks", name: "St. Patrick's Day", holiday: true, set: { color: "#E6F4EA", liner: "#187A42", sealColor: "#C9A227", ink: "#14532D", paper: "shamrocks", linerPattern: "shamrocks", flap: "pointed", sealShape: "round" } },
  { key: "eid", name: "Eid", holiday: true, set: { color: "#0D3B3E", liner: "#C99A2E", sealColor: "#E2B85A", ink: "#F5E6C4", paper: "stars", linerPattern: "stars", flap: "rounded", sealShape: "scalloped" } },
  { key: "easter", name: "Easter and spring", holiday: true, set: { color: "#EFE6FA", liner: "#8E5CD9", sealColor: "#F7B6C8", ink: "#4A2E6B", paper: "dots", linerPattern: "confetti", flap: "rounded", sealShape: "scalloped" } },
  { key: "july-4", name: "Fourth of July", holiday: true, set: { color: "#F8F8F8", liner: "#1D3E8C", sealColor: "#C1121F", ink: "#14213D", paper: "stripes", linerPattern: "stars", flap: "straight", sealShape: "round" } },
  { key: "halloween", name: "Halloween", holiday: true, set: { color: "#1C1424", liner: "#E8681A", sealColor: "#F07A1A", ink: "#FBD9B8", paper: "pumpkins", linerPattern: "pumpkins", flap: "pointed", sealShape: "scalloped" } },
  { key: "thanksgiving", name: "Thanksgiving and autumn", holiday: true, set: { color: "#C49A6C", liner: "#8C3B12", sealColor: "#B04E16", ink: "#3B2414", paper: "leaves", linerPattern: "leaves", flap: "straight", sealShape: "scalloped" } },
  { key: "diwali", name: "Diwali", holiday: true, set: { color: "#4A1468", liner: "#F28C28", sealColor: "#F5C542", ink: "#FFE2B0", paper: "lanterns", linerPattern: "lanterns", flap: "rounded", sealShape: "scalloped" } },
  { key: "birthday", name: "Birthday party", holiday: true, set: { color: "#FFE9F2", liner: "#D81B55", sealColor: "#8B5CF6", ink: "#5A1840", paper: "confetti", linerPattern: "confetti", flap: "rounded", sealShape: "scalloped" } },
];

export function blankField(type: FieldType): FormField {
  const f: FormField = { id: newId(), type, label: "", help: "", placeholder: "", required: false, options: [], config: {} };
  switch (type) {
    case "short": f.label = "Your answer"; break;
    case "long": f.label = "Tell us more"; break;
    case "email": f.label = "Email"; break;
    case "phone": f.label = "Mobile number"; f.placeholder = "(555) 123-4567"; break;
    case "number": f.label = "How many?"; break;
    case "choice": case "multi": case "dropdown": f.label = "Pick one"; f.options = ["Option 1", "Option 2"]; if (type === "multi") f.label = "Pick any"; break;
    case "icons": f.label = "How do you feel?"; f.config.icons = [...DEFAULT_ICON_CHOICES]; f.options = DEFAULT_ICON_CHOICES.map((k) => ICONS[k].name); break;
    case "colors": f.label = "Pick a colour"; f.config.swatches = { ...structuredClone(SWATCH_DEFAULT), labels: true, size: 36 }; break;
    case "sizes": f.label = "Quantity per size"; f.options = ["S", "M", "L", "XL"]; break;
    case "tickets": f.label = "Tickets"; f.required = true; f.options = ["General admission"]; f.config.tickets = normalizeTickets([{ price: 2500 }], 1); break;
    case "rsvp": f.label = "Will you be there?"; f.options = [...RSVP_DEFAULT_OPTIONS]; f.required = true; f.config.partyMax = 4; f.config.partyLabel = RSVP_DEFAULT_PARTY_LABEL; break;
    case "date": f.label = "Date"; break;
    case "upload": f.label = "Upload your design"; break;
    case "button": f.label = "Learn more"; f.config.url = "https://"; break;
    case "heading": f.label = "Section heading"; break;
    case "text": f.label = "Add some helpful text here."; break;
    case "image": f.config.img = { ...IMG_DEFAULT, src: null }; break;
    case "page": f.config.next = "Next"; f.config.prev = "Back"; break;
  }
  return f;
}

/** The starter blocks for a brand-new form. */
export function starterFields(): FormField[] {
  const name = blankField("short"); name.label = "Your name"; name.required = true;
  const phone = blankField("phone"); phone.required = true; phone.help = "We'll text you when your order is ready.";
  const item = blankField("choice"); item.label = "What would you like?"; item.options = ["T-shirt", "Hoodie", "Cap"]; item.required = true;
  const notes = blankField("long"); notes.label = "Anything else?";
  return [name, phone, item, notes, blankField("submit")];
}

/** Starter questions when a form becomes an RSVP form (added only if it has no RSVP question yet). */
export function rsvpStarterFields(): FormField[] {
  const rsvp = blankField("rsvp");
  const name = blankField("short"); name.label = "Your name"; name.required = true;
  const email = blankField("email"); email.required = true; email.help = "We'll email your confirmation and a link to change your reply.";
  return [rsvp, name, email];
}

/** Pages of a form, split at page breaks. Used by the renderer for multi-step forms. */
export function pagesOf(form: FormModel) {
  const pages: { blocks: { f: FormField; i: number }[]; pb: { f: FormField; i: number } | null }[] = [{ blocks: [], pb: null }];
  form.fields.forEach((f, i) => {
    if (f.type === "page") {
      pages[pages.length - 1].pb = { f, i };
      pages.push({ blocks: [], pb: null });
    } else pages[pages.length - 1].blocks.push({ f, i });
  });
  // A trailing page break with nothing after it is ignored.
  const last = pages[pages.length - 1];
  if (!last.blocks.length && pages.length > 1) { pages.pop(); pages[pages.length - 1].pb = null; }
  return pages;
}

// ---------------------------------------------------------------- builder helpers
/** Fonts for one element: the form's heading or body font, or any font by group. */
export const FONT_OPTS: [string, string][] = [["head", "Form heading font"], ["body", "Form body font"], ...Object.entries(FONT_CATALOG).map(([k, f]) => [k, f.label] as [string, string])];
export const FONT_OPT_GROUPS: { group: string; options: [string, string][] }[] = [
  { group: "From the form's font style", options: [["head", "Form heading font"], ["body", "Form body font"]] },
  ...FONT_GROUPS.map((g) => ({ group: g, options: Object.entries(FONT_CATALOG).filter(([, f]) => f.group === g).map(([k, f]) => [k, f.label] as [string, string]) })),
];

/** Every font a form uses (its font style plus any fonts set on elements), so only those are loaded. */
export function usedFontKeys(form: FormModel): Set<string> {
  const out = new Set<string>();
  const preset = FONTS[form.design.theme.font] || FONTS.clean;
  out.add(preset.head); out.add(preset.body);
  const add = (st: unknown) => { const f = obj(st).font; if (typeof f === "string" && f in FONT_CATALOG) out.add(f); };
  Object.values(form.design.shared).forEach(add);
  Object.values(form.design.el).forEach(add);
  for (const f of form.fields) {
    f.config.optMeta?.forEach((m) => add(m.style));
    if (f.config.mockup?.on) for (const k of mockFontKeys(form, f.config.mockup)) out.add(k);
  }
  return out;
}
export const WEIGHTS: [number, string][] = [[300, "Light"], [400, "Regular"], [500, "Medium"], [600, "Semibold"], [700, "Bold"], [800, "Extra bold"]];
export const KIND_PLURAL: Record<string, string> = { button: "buttons", input: "input boxes", choice: "option buttons", label: "labels", help: "help text", heading: "headings", text: "text blocks" };
export const LOCKABLE = new Set<FieldType>(["short", "email", "phone", "number", "date"]);

/** A stand-in element of a kind, used to show and edit the shared style for "all buttons" etc. */
export function repEl(kind: string): El {
  const f = (type: FieldType) => ({ ...blankField(type), id: "__rep" });
  switch (kind) {
    case "button": return { kind, btn: "submit", sid: "__rep", name: "All buttons" };
    case "input": return { kind, f: f("short"), sid: "__rep", name: "All input boxes" };
    case "choice": return { kind, f: f("choice"), sid: "__rep", name: "All option buttons" };
    case "help": return { kind, f: f("short"), sid: "__rep", name: "All help text" };
    default: return { kind, sid: "__rep", name: kind };
  }
}
/** The shared style for an element's kind (theme defaults plus "all of this kind" settings), without its own overrides. */
export function computedShared(form: FormModel, el: El): Style {
  const shared = (SHARED_KINDS as readonly string[]).includes(el.kind) ? form.design.shared[el.kind as SharedKind] : null;
  return merge(elDefault(form, el), shared);
}
