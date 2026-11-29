/**
 * Animated page backgrounds (snow, confetti, hearts, leaves...) and holiday themes that use them.
 *
 * Each effect is three tiled SVG layers (far, middle, near) drawn behind the form card. Every layer moves by a
 * whole number of tiles per loop, so it repeats seamlessly, and only `transform` and `opacity` animate (cheap on
 * phones). Everything is CSS: no script, no network requests (the tiles are data: URLs, allowed by the CSP).
 * People who ask for reduced motion see the particles standing still, and every form has a pause button.
 */
import { cc } from "./color";

export type FxKind = "none" | "snow" | "confetti" | "hearts" | "leaves" | "petals" | "stars" | "sparkles" | "lanterns" | "balloons" | "bats";
type Motion = "fall" | "drift" | "rise" | "twinkle" | "fly";

export const FX: Record<FxKind, { name: string; motion: Motion; colors: string[]; scale: number }> = {
  none: { name: "None", motion: "fall", colors: [], scale: 1 },
  snow: { name: "Falling snow", motion: "fall", colors: ["#FFFFFF"], scale: 0.55 },
  confetti: { name: "Confetti", motion: "drift", colors: ["#FF4F7B", "#FFC83D", "#3DB2FF", "#5BD08A"], scale: 0.8 },
  hearts: { name: "Floating hearts", motion: "rise", colors: ["#FF5C8A", "#FF9DB5", "#E0244F"], scale: 1 },
  leaves: { name: "Autumn leaves", motion: "drift", colors: ["#D9622B", "#E8A33A", "#B8402A", "#8C5A2B"], scale: 1.15 },
  petals: { name: "Spring petals", motion: "drift", colors: ["#EE7FA3", "#F7B6C8", "#D9577F"], scale: 0.85 },
  stars: { name: "Twinkling stars", motion: "twinkle", colors: ["#FFE08A", "#FFFFFF"], scale: 0.75 },
  sparkles: { name: "Gold sparkles", motion: "twinkle", colors: ["#F5C542", "#FFE9A8", "#FFFFFF"], scale: 0.85 },
  lanterns: { name: "Glowing lanterns", motion: "rise", colors: ["#E63B2E", "#F59E2E", "#F5C542"], scale: 1.45 },
  balloons: { name: "Balloons", motion: "rise", colors: ["#FF5C8A", "#3DB2FF", "#FFC83D", "#8B5CF6"], scale: 1.7 },
  bats: { name: "Flying bats", motion: "fly", colors: ["#1B1426", "#3A2A4D"], scale: 1.35 },
};
export const FX_KINDS = Object.keys(FX) as FxKind[];
export const FX_AMOUNTS = [["light", "Light"], ["medium", "Medium"], ["heavy", "Lots"]] as const;
export const FX_SPEEDS = [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]] as const;

export type FxSettings = { kind: FxKind; colors: string[]; amount: "light" | "medium" | "heavy"; speed: "slow" | "normal" | "fast" };
export const FX_NONE: FxSettings = { kind: "none", colors: [], amount: "medium", speed: "normal" };
export const MAX_FX_COLORS = 4;

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function normalizeFx(raw: unknown): FxSettings {
  const o = obj(raw);
  const kind = (FX_KINDS as string[]).includes(String(o.kind)) ? (o.kind as FxKind) : "none";
  if (kind === "none") return { ...FX_NONE };
  const colors = (Array.isArray(o.colors) ? o.colors : []).map((c) => cc(c)).filter((c): c is string => !!c).slice(0, MAX_FX_COLORS);
  return {
    kind,
    colors: colors.length ? colors : [...FX[kind].colors],
    amount: o.amount === "light" || o.amount === "heavy" ? o.amount : "medium",
    speed: o.speed === "slow" || o.speed === "fast" ? o.speed : "normal",
  };
}

// ---------------------------------------------------------------- particle shapes (drawn in a 24 x 24 box)
function shape(kind: FxKind, color: string): string {
  const f = `fill='${color}'`;
  switch (kind) {
    case "snow": return `<circle cx='12' cy='12' r='11' ${f}/>`;
    case "confetti": return `<rect x='4' y='9' width='16' height='6' rx='1' ${f}/>`;
    case "hearts": return `<path d='M12 21s-7.2-4.5-9.4-8.7C1 8.9 3 5 6.7 5c2 0 3.6 1.1 5.3 3.1C13.7 6.1 15.3 5 17.3 5 21 5 23 8.9 21.4 12.3 19.2 16.5 12 21 12 21z' ${f}/>`;
    case "leaves": return `<path d='M12 1.5C5.5 6 3.8 12.5 6 18c1.2 2.4 3.3 3.7 6 4.5 2.7-.8 4.8-2.1 6-4.5 2.2-5.5.5-12-6-16.5z' ${f}/><path d='M12 4v18' stroke='#00000033' stroke-width='1.1' fill='none'/>`;
    case "petals": return `<ellipse cx='12' cy='12' rx='6' ry='10.5' ${f}/>`;
    case "stars": return `<path d='M12 1.5l3.1 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.3l-6.4 3.6 1.5-7.1-5.4-4.9 7.2-.8z' ${f}/>`;
    case "sparkles": return `<path d='M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0z' ${f}/>`;
    case "lanterns": return `<circle cx='12' cy='12' r='11.5' ${f} fill-opacity='.22'/><rect x='6' y='5' width='12' height='14' rx='5.5' ${f}/><rect x='8.5' y='3' width='7' height='2.4' rx='1' fill='#00000055'/><rect x='8.5' y='18.6' width='7' height='2.4' rx='1' fill='#00000055'/>`;
    case "balloons": return `<ellipse cx='12' cy='8.5' rx='6.5' ry='7.8' ${f}/><path d='M11 16.2h2l-1 1.6z' ${f}/><path d='M12 17.6c-1.4 2 1.4 3.4 0 6' stroke='${color}' stroke-opacity='.7' stroke-width='.8' fill='none'/>`;
    case "bats": return `<path d='M12 9.5c-.7-1.5-1.9-2-1.9-2s.5 1.5-.3 2.4C8.2 8 4.6 8 2 10.4c2 0 3.6 1.8 3.8 3.8 1-1 2.7-1.1 3.6-.1.9-1 1.7-1 2.6.4.9-1.4 1.7-1.4 2.6-.4.9-1 2.6-.9 3.6.1.2-2 1.8-3.8 3.8-3.8C19.4 8 15.8 8 14.2 9.9c-.8-.9-.3-2.4-.3-2.4s-1.2.5-1.9 2z' ${f}/>`;
    default: return "";
  }
}

// Small deterministic random numbers, so a design always draws the same tiles (server and browser agree).
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}
const hash = (t: string) => [...t].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);

/** Tile size, particle size and count, and opacity for each of the three layers (far to near). */
const LAYERS = [
  { T: 300, size: [7, 11], count: { light: 7, medium: 12, heavy: 20 }, op: 0.55 },
  { T: 420, size: [12, 18], count: { light: 5, medium: 8, heavy: 13 }, op: 0.78 },
  { T: 560, size: [19, 28], count: { light: 3, medium: 5, heavy: 8 }, op: 0.95 },
] as const;

/** One layer's tile, as a CSS url(). */
export function fxTile(fx: FxSettings, layer: 0 | 1 | 2): string | null {
  if (fx.kind === "none" || !fx.colors.length) return null;
  const L = LAYERS[layer], k = FX[fx.kind], rand = rng(hash(`${fx.kind}:${layer}:${fx.amount}:${fx.colors.join()}`));
  const n = L.count[fx.amount];
  let body = "";
  for (let i = 0; i < n; i++) {
    const s = (L.size[0] + rand() * (L.size[1] - L.size[0])) * k.scale;
    const x = s / 2 + rand() * (L.T - s), y = s / 2 + rand() * (L.T - s);
    const upright = fx.kind === "lanterns" || fx.kind === "balloons" || fx.kind === "bats" || fx.kind === "hearts";
    const rot = upright ? (rand() - 0.5) * 24 : rand() * 360;
    const col = (cc(fx.colors[i % fx.colors.length]) || "#FFFFFF").slice(0, 7);
    const op = (L.op * (0.75 + rand() * 0.25)).toFixed(2);
    body += `<g transform='translate(${(x - s / 2).toFixed(1)} ${(y - s / 2).toFixed(1)}) rotate(${rot.toFixed(0)} ${(s / 2).toFixed(1)} ${(s / 2).toFixed(1)}) scale(${(s / 24).toFixed(3)})' opacity='${op}'>${shape(fx.kind, col)}</g>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${L.T}' height='${L.T}' viewBox='0 0 ${L.T} ${L.T}'>${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** A small still picture of an effect, for theme previews in the builder (about 100 x 70). */
export function fxPreviewTile(fx: FxSettings): string | null {
  if (fx.kind === "none" || !fx.colors.length) return null;
  const rand = rng(hash(`preview:${fx.kind}:${fx.colors.join()}`)), k = FX[fx.kind];
  const W = 100, H = 70;
  let body = "";
  for (let i = 0; i < 9; i++) {
    const sz = (7 + rand() * 6) * Math.min(k.scale, 1.3);
    // Keep particles to the sides and corners, where the little form card doesn't cover them.
    const x = i % 2 ? 4 + rand() * 20 : W - 24 + rand() * 20, y = 3 + rand() * (H - sz - 6);
    const col = (cc(fx.colors[i % fx.colors.length]) || "#FFFFFF").slice(0, 7);
    body += `<g transform='translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(sz / 24).toFixed(3)})'>${shape(fx.kind, col)}</g>`;
  }
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}' preserveAspectRatio='none'>${body}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** How far each layer moves per loop (whole tiles, so the loop is seamless) and how long the loop takes. */
function travel(motion: Motion, layer: number, T: number, speed: FxSettings["speed"]) {
  const m = speed === "slow" ? 1.6 : speed === "fast" ? 0.6 : 1;
  const pxPerSec = [24, 40, 62][layer];
  switch (motion) {
    case "fall": return { dx: layer === 1 ? T : 0, dy: 2 * T, s: (2 * T / pxPerSec) * m };
    case "drift": return { dx: T, dy: 2 * T, s: (2 * T / pxPerSec) * m };
    case "rise": return { dx: layer === 2 ? -T : 0, dy: -2 * T, s: (2 * T / (pxPerSec * 0.7)) * m };
    case "fly": return { dx: -2 * T, dy: layer === 1 ? -T : 0, s: (2 * T / (pxPerSec * 1.2)) * m };
    case "twinkle": return { dx: 0, dy: T, s: (T / 6) * m };
  }
}

/** CSS for a form's animated background. The layers are `.qf-fx > i` inside the form wrapper W. */
export function fxCss(W: string, fx: FxSettings): string {
  if (fx.kind === "none") return "";
  const motion = FX[fx.kind].motion;
  let o = "";
  LAYERS.forEach((L, i) => {
    const url = fxTile(fx, i as 0 | 1 | 2);
    if (!url) return;
    const t = travel(motion, i, L.T, fx.speed);
    const name = `qfx-${fx.kind}-${i}`;
    o += `@keyframes ${name}{to{transform:translate3d(${t.dx}px,${t.dy}px,0)}}`;
    const anim = motion === "twinkle"
      ? `${name} ${t.s.toFixed(1)}s linear infinite,qfx-twinkle ${(3 + i * 1.3).toFixed(1)}s ease-in-out ${(-i * 0.9).toFixed(1)}s infinite`
      : `${name} ${t.s.toFixed(1)}s linear infinite`;
    // Each layer starts a little into its loop, so the layers don't line up.
    o += `${W} .qf-fx>i:nth-child(${i + 1}){inset:-${2 * L.T}px;background-image:${url};background-size:${L.T}px ${L.T}px;animation:${anim};animation-delay:${(-t.s * (0.17 + i * 0.29)).toFixed(1)}s${motion === "twinkle" ? `,${(-i * 0.9).toFixed(1)}s` : ""}}`;
  });
  return o;
}

// ---------------------------------------------------------------- holiday and seasonal themes
export type HolidayTheme = {
  key: string;
  name: string;
  /** Colours, font and shape for the form. */
  theme: { page: string; card: string; text: string; accent: string; accentText: string; font: string; radius?: string };
  /** A subtle page texture under the animation (optional). */
  page?: { tex: string; texColor: string; texOp: number; texScale: number };
  fx: Omit<FxSettings, "colors"> & { colors?: string[] };
};

export const HOLIDAYS: HolidayTheme[] = [
  { key: "christmas", name: "Christmas", theme: { page: "#0F3D2E", card: "#FFFDF7", text: "#1E2A24", accent: "#C8242F", accentText: "#FFFFFF", font: "classic", radius: "rounded" }, fx: { kind: "snow", amount: "medium", speed: "normal" } },
  { key: "winter", name: "Winter wonderland", theme: { page: "#1D3B5C", card: "#F6FAFF", text: "#16263A", accent: "#2D67BC", accentText: "#FFFFFF", font: "elegant", radius: "rounded" }, fx: { kind: "snow", amount: "heavy", speed: "slow", colors: ["#FFFFFF", "#CFE6FF"] } },
  { key: "hanukkah", name: "Hanukkah", theme: { page: "#14306B", card: "#FFFFFF", text: "#14244A", accent: "#2F6FDB", accentText: "#FFFFFF", font: "classic", radius: "rounded" }, fx: { kind: "stars", amount: "medium", speed: "slow", colors: ["#FFFFFF", "#BFD4FF", "#F5C542"] } },
  { key: "kwanzaa", name: "Kwanzaa", theme: { page: "#1A1A1A", card: "#FFF8EC", text: "#1A1A1A", accent: "#B3261E", accentText: "#FFFFFF", font: "bold", radius: "slight" }, fx: { kind: "confetti", amount: "light", speed: "slow", colors: ["#B3261E", "#1E7B34", "#F5C542"] } },
  { key: "new-year", name: "New Year's Eve", theme: { page: "#0E0E14", card: "#17171F", text: "#F6F1E3", accent: "#E7C25B", accentText: "#17171F", font: "luxury", radius: "slight" }, fx: { kind: "sparkles", amount: "heavy", speed: "normal" } },
  { key: "lunar-new-year", name: "Lunar New Year", theme: { page: "#8E1B1B", card: "#FFF7E8", text: "#3A1010", accent: "#C8102E", accentText: "#FFF1C1", font: "classic", radius: "rounded" }, fx: { kind: "lanterns", amount: "light", speed: "slow" } },
  { key: "valentines", name: "Valentine's Day", theme: { page: "#5C1530", card: "#FFF5F7", text: "#3B0F1E", accent: "#D6336C", accentText: "#FFFFFF", font: "whimsical", radius: "pill" }, fx: { kind: "hearts", amount: "medium", speed: "normal" } },
  { key: "st-patricks", name: "St. Patrick's Day", theme: { page: "#14532D", card: "#FBFFF8", text: "#14281C", accent: "#187A42", accentText: "#FFFFFF", font: "playful", radius: "rounded" }, fx: { kind: "confetti", amount: "medium", speed: "normal", colors: ["#2BB25F", "#7EE0A1", "#F5C542"] } },
  { key: "eid", name: "Eid", theme: { page: "#0D3B3E", card: "#FFFCF4", text: "#13292A", accent: "#C99A2E", accentText: "#13292A", font: "elegant", radius: "rounded" }, fx: { kind: "stars", amount: "light", speed: "slow", colors: ["#F5D27A", "#FFFFFF"] } },
  { key: "easter", name: "Easter and spring", theme: { page: "#F4E7F4", card: "#FFFFFF", text: "#3B2A45", accent: "#7F43CF", accentText: "#FFFFFF", font: "whimsical", radius: "pill" }, page: { tex: "dots", texColor: "#9B5DE5", texOp: 10, texScale: 22 }, fx: { kind: "petals", amount: "medium", speed: "slow" } },
  { key: "july-4", name: "Fourth of July", theme: { page: "#14213D", card: "#FFFFFF", text: "#14213D", accent: "#C1121F", accentText: "#FFFFFF", font: "sporty", radius: "slight" }, fx: { kind: "stars", amount: "heavy", speed: "normal", colors: ["#FFFFFF", "#E63946", "#8FB8FF"] } },
  { key: "halloween", name: "Halloween", theme: { page: "#E86A17", card: "#1C1424", text: "#FBEBDD", accent: "#FF8A1F", accentText: "#1C1424", font: "poster", radius: "slight" }, fx: { kind: "bats", amount: "light", speed: "normal" } },
  { key: "thanksgiving", name: "Thanksgiving and autumn", theme: { page: "#5A2E14", card: "#FFF8EE", text: "#3A2414", accent: "#AD4B14", accentText: "#FFFFFF", font: "classic", radius: "rounded" }, page: { tex: "linen", texColor: "#FFFFFF", texOp: 8, texScale: 20 }, fx: { kind: "leaves", amount: "medium", speed: "slow" } },
  { key: "diwali", name: "Diwali", theme: { page: "#3B0A57", card: "#FFF8EC", text: "#2A0B3B", accent: "#F28C28", accentText: "#2A0B3B", font: "elegant", radius: "rounded" }, fx: { kind: "lanterns", amount: "medium", speed: "slow", colors: ["#F5C542", "#F28C28", "#FF5C8A"] } },
  { key: "birthday", name: "Birthday party", theme: { page: "#FFE9F2", card: "#FFFFFF", text: "#2B1B3D", accent: "#D81B55", accentText: "#FFFFFF", font: "party", radius: "pill" }, fx: { kind: "balloons", amount: "light", speed: "normal" } },
];
export const holidayByKey = (k: string) => HOLIDAYS.find((h) => h.key === k);
