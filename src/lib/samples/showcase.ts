// The homepage's sample form library: six fictional brands, each a complete form built only from what the
// real form builder supports (cover page, envelope, heading artwork, artwork blocks between questions,
// per-option artwork, fonts, colours, textures, holiday scenes and animated backgrounds).
// None of these brands, events or people are real customers. The artwork is original and served from
// /public/samples, under the same "{folder}/{file}" path shape the builder uses for uploads.
import { blankField, IMG_DEFAULT, normalizeDesign, normalizeSettings, type FormField, type FormModel } from "@/lib/design/engine";
import { artDefaultFor, normalizeArt, normalizeSwatches } from "@/lib/design/media";
import { normalizeTickets } from "@/lib/pricing";
import type { SceneKey } from "@/lib/design/holiday-art";

/** Where the sample artwork lives: assetBase + "/" + path → /samples/{folder}/{file}.webp */
export const SAMPLE_ASSET_BASE = "/samples";
const FOLDER = "5a3b1e00-0000-4000-8000-00000000a001";
const path = (file: string) => `${FOLDER}/${file}.webp`;

export type SampleKey = "wedding" | "holiday" | "printing" | "corporate" | "engraving" | "festival";
export type ShowcaseSample = {
  key: SampleKey;
  /** The fictional brand that owns the form. */
  business: string;
  /** Short label for the picker. */
  label: string;
  /** What kind of experience it is. */
  kind: string;
  /** One line on what this sample shows off. */
  shows: string;
  /** Picker swatch colours. */
  swatch: [string, string];
  /** The real builder features each page of this sample uses (shown under the preview). */
  pages: { cover: string[]; form: string[]; thanks: string[] };
  build: () => FormModel;
};

// ---------------------------------------------------------------- helpers

/** Deterministic ids so a sample renders the same on every request. */
function ids(n: number) {
  let i = 0;
  return () => `5a3b1e00-0000-4000-8000-${String(n).padStart(4, "0")}${String(++i).padStart(8, "0")}`;
}

function art(file: string, alt: string, where: "head" | "field" | "option" | "cover", extra: Record<string, unknown> = {}) {
  return normalizeArt({ ...artDefaultFor(where), src: { path: path(file) }, name: file, alt, ...extra }, artDefaultFor(where));
}

type Make = (type: Parameters<typeof blankField>[0], label: string, extra?: Partial<FormField>) => FormField;
function maker(next: () => string): Make {
  return (type, label, extra = {}) => {
    const f = blankField(type);
    f.id = next();
    f.label = label;
    Object.assign(f, extra);
    return f;
  };
}

/** An artwork block between questions. */
function artwork(make: Make, file: string, alt: string, img: Partial<typeof IMG_DEFAULT> = {}): FormField {
  const f = make("image", "");
  f.config.img = { ...IMG_DEFAULT, src: { path: path(file) }, alt, name: file, w: 100, wUnit: "%", fit: "contain", br: 0, ...img };
  return f;
}

/** A choice question whose options each carry their own artwork. */
function withOptionArt(f: FormField, files: string[], w = 96): FormField {
  f.config.optMeta = f.options.map((o, i) => ({ art: art(files[i], o, "option", { w, wUnit: "px", br: 14 }), swatches: null, style: {} }));
  f.config.display = "buttons";
  return f;
}

function swatches(f: FormField, items: [string, string][]): FormField {
  f.config.swatches = normalizeSwatches({ items: items.map(([color, label]) => ({ color, label })), size: 34, selectable: true, labels: true });
  return f;
}

type Opts = {
  id: string;
  title: string;
  mode: "order" | "rsvp";
  eventDate?: string;
  venue?: string;
  intro: string;
  thanks: string;
  submit: string;
  design: Record<string, unknown>;
  cover: Record<string, unknown>;
  rsvp?: Record<string, unknown>;
  fields: FormField[];
  submitId: string;
};

function model(o: Opts): FormModel {
  const design = normalizeDesign(o.design);
  const settings = normalizeSettings({ mode: o.mode, ...(o.rsvp ? { rsvp: o.rsvp } : {}) });
  const env = { ...settings.cover.envelope, ...((o.cover.envelope as object) ?? {}) };
  settings.cover = { ...settings.cover, ...o.cover, envelope: env } as typeof settings.cover;
  const submit = blankField("submit");
  submit.id = o.submitId;
  return {
    id: o.id, title: o.title, slug: "sample", eventDate: o.eventDate ?? null, venue: o.venue ?? "",
    intro: o.intro, thanks: o.thanks, submitLabel: o.submit, settings, design, fields: [...o.fields, submit],
  };
}

// ---------------------------------------------------------------- 1. Luxury wedding (RSVP)

function wedding(): FormModel {
  const next = ids(1), make = maker(next);
  const rsvp = make("rsvp", "Will you join us?", { required: true });
  rsvp.config.partyMax = 4;
  rsvp.config.partyLabel = "How many in your party, including you?";
  const dinner = make("choice", "Dinner", { required: true, options: ["Herb-roasted chicken", "Seared salmon", "Wild mushroom risotto"], help: "Served family style under the oaks." });
  dinner.config.display = "buttons";
  return model({
    id: next(), title: "Amara & Theo", mode: "rsvp", eventDate: "2027-06-12", venue: "Larkspur Gardens, Hudson Valley",
    intro: "Together with their families, Amara and Theo invite you to celebrate their wedding.",
    thanks: "Thank you, {name}. Your reply is saved for {guests}, and we can't wait to celebrate with you.",
    submit: "Send my reply",
    design: {
      theme: { page: "#EFE6D8", card: "#FFFDF8", text: "#3B3A36", accent: "#8A6B3E", radius: "slight", font: "wedding", layout: "banner" },
      card: { tex: "linen", texColor: "#B8925A", texOp: 7, texScale: 18 },
      headArt: art("wedding-sprig", "Blush roses and eucalyptus", "head", { w: 74, wUnit: "%" }),
      coverArt: art("wedding-cover", "A floral arch of blush roses, eucalyptus and gold", "cover"),
      fx: { kind: "petals", amount: "light", speed: "slow", colors: [] },
    },
    cover: {
      on: true, heading: "Together with their families", text: "Amara & Theo request the pleasure of your company. Saturday, June 12, 2027.", button: "Open your invitation",
      effect: "unveil", sparkle: true, frame: "double", foil: true,
      envelope: { on: true, color: "#F1E8DA", liner: "#8FA58A", seal: "initials", initials: "AT", front: "For our dear guest", prompt: "Tap the seal to open", flap: "rounded", paper: "linen", linerPattern: "leaves", sealColor: "#B8925A", sealShape: "scalloped", ink: "#5C4A2E", size: "medium", glow: true },
    },
    rsvp: { start: "16:00", end: "23:00", deadline: "2027-05-01", titles: { yes: "We'll see you there!", no: "You'll be missed", maybe: "We hope you can make it", wait: "You're on the waitlist" } },
    submitId: next(),
    fields: [
      make("heading", "Your reply"),
      make("short", "Your name", { required: true }),
      make("email", "Email", { required: true, help: "We'll send your confirmation and a calendar invite." }),
      rsvp,
      artwork(make, "wedding-garland", "A garland of roses and eucalyptus", { w: 100 }),
      make("heading", "At the table"),
      dinner,
      make("long", "Allergies or dietary needs", { placeholder: "Anything the kitchen should know" }),
      artwork(make, "wedding-table", "A menu card framed in roses", { w: 70 }),
      make("heading", "On the dance floor"),
      make("short", "Request a song", { placeholder: "The one that gets you dancing", config: { maxChars: 60, showCount: true } }),
      make("long", "A note for the couple", { config: { maxChars: 280, showCount: true } }),
    ],
  });
}

// ---------------------------------------------------------------- 2. Seasonal holiday activation (orders)

function holiday(): FormModel {
  const next = ids(2), make = maker(next);
  const keepsake = withOptionArt(make("choice", "Keepsake", { required: true, options: ["Glass bauble", "Knit stocking", "Enamel mug"] }), ["holiday-bauble", "holiday-stocking", "holiday-mug"]);
  keepsake.config.prices = [1800, 2600, 2200];
  const nameToAdd = make("short", "Name to add", { required: true, help: "Up to 14 letters. Watch it appear on your keepsake.", placeholder: "MAYA", config: { maxChars: 14, showCount: true } });
  const colour = swatches(make("colors", "Lettering colour", { required: true }), [["#E2B04A", "Gold"], ["#FFFFFF", "Snow white"], ["#C8382E", "Berry red"], ["#1E4D3A", "Pine"]]);
  // Live preview: the name drawn on the chosen keepsake, in the chosen colour.
  nameToAdd.config.mockup = {
    on: true, items: keepsake.id, image: null, fontFrom: null, fontMap: [], font: "greatvibes", colorFrom: colour.id, itemColor: {}, color: "#E2B04A", look: "print", mm: 20,
    boxes: { 0: { x: 31, y: 36, w: 38, h: 12, r: -3 }, 1: { x: 35, y: 15, w: 33, h: 11, r: 0 }, 2: { x: 30, y: 62, w: 38, h: 13, r: 0 } },
  };
  return model({
    id: next(), title: "Winter Makers Pop-up", mode: "order", venue: "Union Square Holiday Market",
    intro: "Pick a keepsake and we'll personalise it while you browse the market.",
    thanks: "Thanks! Order {order_number} is in the queue. We'll text you the moment your keepsake is ready.",
    submit: "Place my order",
    design: {
      theme: { page: "#12352B", card: "#FFF8EC", text: "#2B1D14", accent: "#C8382E", radius: "rounded", font: "classic", layout: "banner" },
      card: { tex: "dots", texColor: "#C8382E", texOp: 5, texScale: 16 },
      headArt: art("holiday-ribbon", "A pine garland hung with baubles", "head", { w: 100, wUnit: "%" }),
      coverArt: art("holiday-cover", "Red, gold and green baubles hanging from pine branches", "cover"),
      scene: "christmas" satisfies SceneKey,
      fx: { kind: "snow", amount: "medium", speed: "slow", colors: [] },
    },
    cover: { on: true, heading: "Make it yours this season", text: "Personalised baubles, stockings and mugs, made live at the market.", button: "Start your order", effect: "fade", sparkle: true, frame: "line" },
    submitId: next(),
    fields: [
      make("heading", "Choose your keepsake"),
      keepsake,
      nameToAdd,
      colour,
      artwork(make, "holiday-ribbon", "A pine garland hung with baubles"),
      make("heading", "Finishing touches"),
      make("choice", "Gift wrap", { options: ["Yes, wrap it", "No thanks"] }),
      make("dropdown", "Collect", { required: true, options: ["In about 20 minutes", "In about 45 minutes", "Later today"] }),
      make("short", "Your name", { required: true }),
      make("phone", "Mobile number", { required: true, help: "We'll text you when it's ready." }),
    ],
  });
}

// ---------------------------------------------------------------- 3. Live printing (orders)

function printing(): FormModel {
  const next = ids(3), make = maker(next);
  const blank = withOptionArt(make("choice", "Pick your blank", { required: true, options: ["Heavyweight tee", "Canvas tote", "Dad cap"] }), ["print-tee", "print-tote", "print-cap"]);
  blank.config.prices = [2800, 2000, 2400];
  const design = withOptionArt(make("choice", "Pick your print", { required: true, options: ["Lightning", "Bloom", "Retro sun"] }), ["print-design-bolt", "print-design-bloom", "print-design-sun"]);
  return model({
    id: next(), title: "Inkrush Live Print Lab", mode: "order", venue: "Brooklyn Makers Fair · Booth 14",
    intro: "Pick a blank, pick a print, and watch it come off the press.",
    thanks: "It's on the press! Order {order_number} is queued. We'll text you when it's dry and ready.",
    submit: "Send to the press",
    design: {
      theme: { page: "#1E1B4B", card: "#FFF8EC", text: "#1E1B4B", accent: "#FF3D7F", radius: "square", font: "poster", layout: "banner" },
      art: { path: path("print-banner") },
      page: { tex: "dots", texColor: "#FF3D7F", texOp: 18, texScale: 20 },
      coverArt: art("print-design-bolt", "A yellow lightning bolt over pink halftone dots", "cover", { w: 62, wUnit: "%" }),
    },
    cover: { on: true, heading: "Print it live.", text: "Choose your piece and your design, then watch it come off the press in minutes.", button: "Start printing", effect: "unveil", sparkle: false, frame: "none" },
    submitId: next(),
    fields: [
      make("heading", "1. Your blank"),
      blank,
      make("heading", "2. Your print"),
      design,
      make("choice", "Placement", { required: true, options: ["Front", "Back", "Front and back"] }),
      swatches(make("colors", "Ink colour", { required: true }), [["#FF3D7F", "Hot pink"], ["#FFD23F", "Sun yellow"], ["#3DDCFF", "Electric blue"], ["#1E1B4B", "Midnight"]]),
      make("sizes", "Tee sizes", { options: ["S", "M", "L", "XL"], help: "Only for tees." }),
      make("upload", "Or bring your own artwork", { help: "PNG or JPG. We'll check it with you before it's printed." }),
      make("heading", "3. Where we'll find you"),
      make("short", "Your name", { required: true }),
      make("phone", "Mobile number", { required: true, help: "We'll text you when it's ready." }),
    ],
  });
}

// ---------------------------------------------------------------- 4. Corporate event registration (RSVP)

function corporate(): FormModel {
  const next = ids(4), make = maker(next);
  const attend = make("rsvp", "Will you attend in person?", { required: true });
  attend.config.partyMax = 1;
  return model({
    id: next(), title: "Meridian Summit 2027", mode: "rsvp", eventDate: "2027-03-18", venue: "Pier 27 Conference Hall, San Francisco",
    intro: "One day on the future of live experiences, with keynotes, breakouts and a sunset reception.",
    thanks: "You're registered, {name}. We'll email your badge and the full agenda before the summit.",
    submit: "Register",
    design: {
      theme: { page: "#0E1B3D", card: "#FFFFFF", text: "#0E1B3D", accent: "#19B5A5", radius: "rounded", font: "modern", layout: "side" },
      art: { path: path("corp-side") },
      headArt: art("corp-logo", "Meridian Collective logo", "head", { w: 64, wUnit: "px", align: "left" }),
      coverArt: art("corp-stage", "A stage lit by three spotlights in front of a big screen", "cover"),
    },
    cover: { on: true, heading: "Meridian Summit 2027", text: "March 18 · Pier 27, San Francisco. Keynotes, breakouts and a sunset reception.", button: "Register now", effect: "fade", sparkle: false, frame: "line" },
    rsvp: { start: "09:00", end: "18:30", deadline: "2027-03-04", titles: { yes: "You're registered", no: "Thanks for letting us know", maybe: "We've saved your spot for now", wait: "You're on the waitlist" } },
    submitId: next(),
    fields: [
      make("heading", "About you"),
      make("short", "Full name", { required: true }),
      make("email", "Work email", { required: true }),
      make("short", "Company", { required: true }),
      make("dropdown", "Your role", { options: ["Marketing and brand", "Events and production", "Operations", "Leadership", "Other"] }),
      attend,
      artwork(make, "corp-stage", "The main stage with the keynote on screen", { br: 14 }),
      make("heading", "Your day"),
      make("multi", "Breakout sessions", { options: ["Event tech that disappears", "Brand activations that convert", "Hybrid production", "Greener events"], help: "Pick any. Seats are first come, first served." }),
      make("choice", "Lunch", { options: ["Seasonal grain bowl", "Chicken and greens", "Vegan mezze"] }),
      make("long", "Accessibility needs", { placeholder: "Seating, captions, quiet room…" }),
    ],
  });
}

// ---------------------------------------------------------------- 5. Live engraving activation (orders)

function engraving(): FormModel {
  const next = ids(5), make = maker(next);
  const piece = withOptionArt(make("choice", "Choose your piece", { required: true, options: ["Hip flask", "Fountain pen", "Compact mirror", "Ring dish"] }), ["engrave-flask", "engrave-pen", "engrave-compact", "engrave-dish"], 88);
  piece.config.prices = [6500, 4800, 4200, 3800];
  const style = make("choice", "Lettering style", { required: true, options: ["Script", "Serif", "Block capitals"] });
  style.config.display = "buttons";
  return model({
    id: next(), title: "Aurum & Oak Engraving Bar", mode: "order", venue: "The Grand Atrium · Holiday Gifting Lounge",
    intro: "Choose a keepsake, add your words, and watch it engraved by hand.",
    thanks: "Beautiful choice. Order {order_number} is with our engraver, and we'll text you when it's polished and ready.",
    submit: "Engrave it",
    design: {
      theme: { page: "#141110", card: "#1C1815", text: "#F3E6CC", accent: "#C9A45C", radius: "slight", font: "luxury", layout: "banner" },
      art: { path: path("engrave-cover") },
      card: { tex: "grain", texColor: "#C9A45C", texOp: 6, texScale: 14 },
      coverArt: art("engrave-cover", "A gold hip flask, a fountain pen and a ring dish on a dark table", "cover"),
      fx: { kind: "sparkles", amount: "light", speed: "slow", colors: [] },
    },
    cover: { on: true, heading: "Engraved while you wait", text: "Gold, silver and walnut keepsakes, finished by hand in front of you.", button: "Begin", effect: "unveil", sparkle: true, frame: "line", foil: true },
    submitId: next(),
    fields: [
      piece,
      artwork(make, "engrave-rule", "A gold ornamental rule", { w: 80 }),
      make("heading", "Your engraving"),
      make("short", "Engraving text", { required: true, placeholder: "J & M · 06.12.27", help: "Up to 20 characters, including spaces.", config: { maxChars: 20, showCount: true } }),
      style,
      make("choice", "Placement", { options: ["Front", "Back", "Inside the lid"] }),
      artwork(make, "engrave-rule", "A gold ornamental rule", { w: 80 }),
      make("short", "Your name", { required: true }),
      make("phone", "Mobile number", { required: true, help: "We'll text you when it's ready." }),
    ],
  });
}

// ---------------------------------------------------------------- 6. Festival (tickets and merch)

function festival(): FormModel {
  const next = ids(6), make = maker(next);
  const passes = make("tickets", "Passes", { required: true, options: ["Day pass", "Weekend pass", "VIP weekend"] });
  passes.config.tickets = normalizeTickets([{ price: 4500, qty: 400, max: 6 }, { price: 7900, qty: 300, max: 6 }, { price: 14900, qty: 60, max: 4 }], 3);
  const merch = withOptionArt(make("multi", "Add festival merch", { options: ["Bucket hat", "Sunset tee", "Water bottle"], help: "Collect it at the merch tent with your pass." }), ["fest-hat", "fest-tee", "fest-bottle"]);
  merch.config.prices = [2200, 3000, 1600];
  return model({
    id: next(), title: "Sunwave Festival 2027", mode: "order", eventDate: "2027-07-24", venue: "Rockaway Beach, New York",
    intro: "Two days of music, food and sunsets on the beach.",
    thanks: "You're going to Sunwave! Order {order_number} is confirmed. Show it at the gate and at the merch tent.",
    submit: "Get my passes",
    design: {
      theme: { page: "#5B2A86", card: "#FFF6E8", text: "#2A1240", accent: "#E0218A", radius: "pill", font: "party", layout: "banner" },
      art: { path: path("fest-cover") },
      page: { tex: "waves", texColor: "#FFC93C", texOp: 14, texScale: 26 },
      coverArt: art("fest-cover", "A retro sunset over waves and palm trees", "cover"),
      fx: { kind: "confetti", amount: "light", speed: "normal", colors: [] },
    },
    cover: { on: true, heading: "Sunwave 2027", text: "July 24 and 25 · Rockaway Beach. Music, food and sunsets.", button: "Get your passes", effect: "unveil", sparkle: true, frame: "none" },
    submitId: next(),
    fields: [
      passes,
      artwork(make, "fest-wave", "Bands of sunset colours"),
      make("heading", "Merch, ready at pickup"),
      merch,
      make("sizes", "Tee sizes", { options: ["S", "M", "L", "XL"] }),
      make("heading", "Your details"),
      make("short", "Your name", { required: true }),
      make("email", "Email", { required: true, help: "Your passes arrive here." }),
      make("phone", "Mobile number", { help: "For gate updates on the day." }),
    ],
  });
}

export const SHOWCASE: ShowcaseSample[] = [
  { key: "wedding", pages: { cover: ["Sealed envelope", "Monogram seal", "Cover artwork", "Foil heading"], form: ["Heading artwork", "Artwork between sections", "Floating petals", "RSVP with plus-ones"], thanks: ["Personal message", "Custom reply headline", "Calendar invite"] }, business: "Ivory Lane Events", label: "Luxury wedding", kind: "RSVP invitation", shows: "A sealed envelope, foil lettering, floral artwork between sections and a personal reply page.", swatch: ["#F1E8DA", "#8FA58A"], build: wedding },
  { key: "holiday", pages: { cover: ["Cover artwork", "Christmas scene", "Falling snow"], form: ["Live name preview on the keepsake", "Artwork on each keepsake", "Letter limit", "Colour swatches"], thanks: ["Order number", "Your message", "Same scene and snow"] }, business: "Northlight Makers", label: "Holiday activation", kind: "Live personalisation", shows: "A Christmas scene with falling snow, artwork on every keepsake and a name with a letter limit.", swatch: ["#12352B", "#C8382E"], build: holiday },
  { key: "printing", pages: { cover: ["Cover artwork", "Unveil effect", "Poster font"], form: ["Banner artwork", "Artwork on every choice", "Ink swatches", "Artwork upload"], thanks: ["Order number", "Your message", "Brand colours"] }, business: "Inkrush Studio", label: "Live printing", kind: "Live activation", shows: "A bold banner, artwork for every blank and print, ink colours, sizes and artwork uploads.", swatch: ["#1E1B4B", "#FF3D7F"], build: printing },
  { key: "corporate", pages: { cover: ["Stage artwork", "Framed cover", "Brand colours"], form: ["Side-by-side layout", "Logo", "Speaker artwork", "Session picks"], thanks: ["Custom headline", "Your message", "Calendar invite"] }, business: "Meridian Collective", label: "Corporate summit", kind: "Event registration", shows: "A side-by-side layout with the brand's logo, stage artwork and session picks.", swatch: ["#0E1B3D", "#19B5A5"], build: corporate },
  { key: "engraving", pages: { cover: ["Product artwork", "Foil heading", "Gold sparkles"], form: ["Artwork on each piece", "Ornament dividers", "Character count", "Dark luxury theme"], thanks: ["Order number", "Your message", "Grain texture"] }, business: "Aurum & Oak", label: "Live engraving", kind: "Live activation", shows: "Dark luxury styling, gold sparkles, product artwork and engraving text with a character count.", swatch: ["#141110", "#C9A45C"], build: engraving },
  { key: "festival", pages: { cover: ["Sunset artwork", "Confetti", "Party font"], form: ["Ticket types", "Merch artwork", "Wave divider", "Sizes"], thanks: ["Order number", "Your message", "Wave background"] }, business: "Sunwave Collective", label: "Summer festival", kind: "Tickets and merch", shows: "Ticket types with prices, merch with artwork, confetti and a sunset cover.", swatch: ["#5B2A86", "#FFC93C"], build: festival },
];
export const showcaseByKey = (k: string) => SHOWCASE.find((s) => s.key === k) ?? null;

// ---------------------------------------------------------------- seasons and occasions

export type SeasonKey = "christmas" | "valentines" | "easter" | "summer" | "halloween" | "wedding" | "corporate" | "launch" | "festival" | "birthday" | "new-year";
type Season = { label: string; heading: string; text: string; theme: Record<string, string>; scene: SceneKey; fx: string; tex?: [string, string, number, number] };
/** One activation form, re-themed for each season or occasion with the builder's real scenes, backgrounds, fonts and colours. */
export const SEASONS: Record<SeasonKey, Season> = {
  christmas: { label: "Christmas", heading: "Holiday gifting bar", text: "Personalised gifts, made while you shop.", theme: { page: "#12352B", card: "#FFF8EC", text: "#2B1D14", accent: "#C8382E", font: "classic" }, scene: "christmas", fx: "snow" },
  valentines: { label: "Valentine's Day", heading: "Love notes, engraved", text: "Initials and dates on keepsakes for two.", theme: { page: "#7A1531", card: "#FFF5F6", text: "#4A0D1E", accent: "#E0244F", font: "romantic" }, scene: "valentines", fx: "hearts" },
  easter: { label: "Easter", heading: "Spring market makers", text: "Pastel prints and personalised baskets.", theme: { page: "#CFE8D9", card: "#FFFDF6", text: "#2E4A3A", accent: "#D9577F", font: "whimsical" }, scene: "easter", fx: "petals" },
  summer: { label: "Summer events", heading: "Beach club print bar", text: "Fresh prints for long summer days.", theme: { page: "#0E7C86", card: "#FFF9EE", text: "#0B3B40", accent: "#FF7A3D", font: "bold" }, scene: "none", fx: "sparkles", tex: ["waves", "#FFFFFF", 14, 24] },
  halloween: { label: "Halloween", heading: "Spooky stitch shop", text: "Monster patches and names in glow-orange thread.", theme: { page: "#1B1426", card: "#FFF4E6", text: "#2A1A12", accent: "#F2711C", font: "playful" }, scene: "halloween", fx: "bats" },
  wedding: { label: "Weddings", heading: "Favours, personalised", text: "Every guest leaves with their name in gold.", theme: { page: "#EFE6D8", card: "#FFFDF8", text: "#3B3A36", accent: "#8A6B3E", font: "wedding" }, scene: "none", fx: "petals", tex: ["linen", "#B8925A", 8, 18] },
  corporate: { label: "Corporate celebrations", heading: "Team swag, made live", text: "Your logo on tees, totes and tumblers.", theme: { page: "#0E1B3D", card: "#FFFFFF", text: "#0E1B3D", accent: "#19B5A5", font: "modern" }, scene: "none", fx: "none", tex: ["grid", "#FFFFFF", 8, 22] },
  launch: { label: "Product launches", heading: "Launch night merch drop", text: "Limited prints, only at the launch.", theme: { page: "#111111", card: "#FFFFFF", text: "#111111", accent: "#7C5CFF", font: "minimal" }, scene: "none", fx: "stars" },
  festival: { label: "Festivals", heading: "Festival patch bar", text: "Pick a patch, we'll press it on.", theme: { page: "#5B2A86", card: "#FFF6E8", text: "#2A1240", accent: "#E0218A", font: "party" }, scene: "none", fx: "confetti", tex: ["waves", "#FFC93C", 14, 26] },
  birthday: { label: "Birthdays", heading: "Party favour station", text: "Names on every favour, ready before the cake.", theme: { page: "#FFD6E7", card: "#FFFFFF", text: "#3A1530", accent: "#8B5CF6", font: "friendly" }, scene: "birthday", fx: "balloons" },
  "new-year": { label: "New Year", heading: "Midnight keepsakes", text: "Engraved flutes for the countdown.", theme: { page: "#101828", card: "#FFFBF0", text: "#1D1A12", accent: "#D4A93A", font: "chic" }, scene: "new-year", fx: "sparkles" },
};
export const SEASON_KEYS = Object.keys(SEASONS) as SeasonKey[];
export const isSeasonKey = (k: string): k is SeasonKey => k in SEASONS;

export function seasonalSample(key: SeasonKey): FormModel {
  const s = SEASONS[key];
  const next = ids(100 + SEASON_KEYS.indexOf(key)), make = maker(next);
  return model({
    id: next(), title: s.heading, mode: "order", intro: s.text,
    thanks: "Thanks! Order {order_number} is in the queue.", submit: "Place my order",
    design: {
      theme: { radius: "rounded", layout: "banner", ...s.theme },
      scene: s.scene,
      fx: s.fx === "none" ? { kind: "none" } : { kind: s.fx, amount: "medium", speed: "slow", colors: [] },
      ...(s.tex ? { page: { tex: s.tex[0], texColor: s.tex[1], texOp: s.tex[2], texScale: s.tex[3] } } : {}),
    },
    cover: { on: true, heading: s.heading, text: s.text, button: "Start your order", effect: "fade", sparkle: true, frame: "line" },
    submitId: next(),
    fields: [make("short", "Name to add", { required: true }), make("phone", "Mobile number", { required: true })],
  });
}
