// Lettering for production files: a customer's text in a catalogue font, at a set capital-letter height in
// millimetres, as outlines (for SVG) and as auto-digitized stitches (for DST, PES and JEF).
//
// The stitches are a simple, predictable recipe, not hand digitizing: a running-stitch underlay around each
// letter, then a 45° tatami fill (rows 0.4 mm apart, stitches up to 3.5 mm, staggered), with tie-ins,
// tie-offs and trims between letters. Thin script hairlines get the underlay run but may be too thin to
// fill. Files should be test-sewn before production.
import { readFileSync } from "node:fs";
import path from "node:path";
import opentype from "opentype.js";

export type Pt = { x: number; y: number };
type Cmd = opentype.PathCommand;

/** Fonts bundled for production files (open licences), keyed like the font catalogue. */
const FONT_DIR = path.join(process.cwd(), "src/lib/embroidery/fonts");
const cache = new Map<string, opentype.Font>();
export function loadFont(key: string): opentype.Font {
  const k = /^[a-z0-9]+$/.test(key) ? key : "system";
  const hit = cache.get(k);
  if (hit) return hit;
  let buf: Buffer;
  try { buf = readFileSync(path.join(FONT_DIR, `${k}.woff`)); } catch { buf = readFileSync(path.join(FONT_DIR, "system.woff")); }
  const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
  cache.set(k, font);
  return font;
}

export type Lettering = {
  /** Per letter: its drawing commands (curves kept, for SVG) and its outline polygons (for stitches), in mm. */
  glyphs: { cmds: Cmd[]; contours: Pt[][] }[];
  /** Bounds in mm (the lettering is centred on 0,0). */
  minX: number; minY: number; maxX: number; maxY: number;
};

function capHeight(font: opentype.Font): number {
  const os2 = font.tables.os2 as { sCapHeight?: number } | undefined;
  if (os2?.sCapHeight && os2.sCapHeight > 0) return os2.sCapHeight;
  const bb = font.charToGlyph("H").getBoundingBox();
  return bb.y2 - bb.y1 || font.unitsPerEm * 0.7;
}

/** Flattens a glyph's commands into closed polygons, with points about every 0.25 mm along curves. */
function flatten(cmds: Cmd[]): Pt[][] {
  const out: Pt[][] = [];
  let cur: Pt[] = [], p: Pt = { x: 0, y: 0 };
  const steps = (len: number) => Math.max(2, Math.min(64, Math.ceil(len / 0.25)));
  for (const c of cmds) {
    if (c.type === "M") { if (cur.length > 2) out.push(cur); cur = [{ x: c.x, y: c.y }]; p = { x: c.x, y: c.y }; }
    else if (c.type === "L") { cur.push({ x: c.x, y: c.y }); p = { x: c.x, y: c.y }; }
    else if (c.type === "Q") {
      const n = steps(Math.hypot(c.x1 - p.x, c.y1 - p.y) + Math.hypot(c.x - c.x1, c.y - c.y1));
      for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; cur.push({ x: u * u * p.x + 2 * u * t * c.x1 + t * t * c.x, y: u * u * p.y + 2 * u * t * c.y1 + t * t * c.y }); }
      p = { x: c.x, y: c.y };
    } else if (c.type === "C") {
      const n = steps(Math.hypot(c.x1 - p.x, c.y1 - p.y) + Math.hypot(c.x2 - c.x1, c.y2 - c.y1) + Math.hypot(c.x - c.x2, c.y - c.y2));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        cur.push({ x: u * u * u * p.x + 3 * u * u * t * c.x1 + 3 * u * t * t * c.x2 + t * t * t * c.x, y: u * u * u * p.y + 3 * u * u * t * c.y1 + 3 * u * t * t * c.y2 + t * t * t * c.y });
      }
      p = { x: c.x, y: c.y };
    } else if (c.type === "Z") { if (cur.length > 2) out.push(cur); cur = []; }
  }
  if (cur.length > 2) out.push(cur);
  return out;
}

/** The text as lettering: capital letters `mm` tall, lines centred, the whole centred on 0,0. */
export function lettering(text: string, fontKey: string, mm: number): Lettering {
  const font = loadFont(fontKey);
  const size = (mm * font.unitsPerEm) / capHeight(font);
  const lineGap = mm * 1.45;
  const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 4);
  const glyphs: Lettering["glyphs"] = [];
  lines.forEach((line, li) => {
    const w = font.getAdvanceWidth(line, size);
    const paths = font.getPaths(line, -w / 2, li * lineGap, size);
    for (const gp of paths) if (gp.commands.length) glyphs.push({ cmds: gp.commands, contours: flatten(gp.commands) });
  });
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const g of glyphs) for (const c of g.contours) for (const q of c) { minX = Math.min(minX, q.x); maxX = Math.max(maxX, q.x); minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y); }
  if (!glyphs.length) return { glyphs, minX: 0, minY: 0, maxX: 0, maxY: 0 };
  // Centre on 0,0 (machines start from the middle of the hoop).
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const mv = (x: number, y: number) => ({ x: x - cx, y: y - cy });
  for (const g of glyphs) {
    g.contours = g.contours.map((c) => c.map((q) => mv(q.x, q.y)));
    g.cmds = g.cmds.map((c) => {
      const o = { ...c } as Record<string, unknown> & Cmd;
      for (const [kx, ky] of [["x", "y"], ["x1", "y1"], ["x2", "y2"]] as const) {
        if (typeof o[kx] === "number") { o[kx] = (o[kx] as number) - cx; o[ky] = (o[ky] as number) - cy; }
      }
      return o;
    });
  }
  return { glyphs, minX: minX - cx, minY: minY - cy, maxX: maxX - cx, maxY: maxY - cy };
}

const n2 = (v: number) => (Math.round(v * 100) / 100).toString();

/** The lettering as an SVG file in millimetres, filled in the thread colour (curves kept, nonzero fill). */
export function letteringSvg(L: Lettering, color: string, title: string): string {
  const pad = 2;
  const x = L.minX - pad, y = L.minY - pad, w = L.maxX - L.minX + pad * 2, h = L.maxY - L.minY + pad * 2;
  const d = L.glyphs.map((g) => g.cmds.map((c) => {
    switch (c.type) {
      case "M": return `M${n2(c.x)} ${n2(c.y)}`;
      case "L": return `L${n2(c.x)} ${n2(c.y)}`;
      case "Q": return `Q${n2(c.x1)} ${n2(c.y1)} ${n2(c.x)} ${n2(c.y)}`;
      case "C": return `C${n2(c.x1)} ${n2(c.y1)} ${n2(c.x2)} ${n2(c.y2)} ${n2(c.x)} ${n2(c.y)}`;
      default: return "Z";
    }
  }).join("")).join("");
  const esc = title.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${n2(w)}mm" height="${n2(h)}mm" viewBox="${n2(x)} ${n2(y)} ${n2(w)} ${n2(h)}">` +
    `<title>${esc}</title><path fill="${color}" fill-rule="nonzero" d="${d}"/></svg>\n`;
}

// ------------------------------------------------------------------ stitches

/** Stitch commands, as in embroidery machine formats. Coordinates are in 0.1 mm, y down, design centred on 0,0. */
export const STITCH = 0, JUMP = 1, TRIM = 2, COLOR_CHANGE = 3, END = 4;
export type Stitch = [x: number, y: number, cmd: number];
export type StitchPattern = { stitches: Stitch[]; colors: number[]; name: string };

export const DIGITIZE = { rowSpacing: 0.4, maxStitch: 3.5, runLength: 2.0, angle: 45, minSpan: 0.5, tie: 0.4, trimOver: 3 };

type Span = { a: number; b: number; y: number };

/** Inside spans of the polygons along a horizontal line (nonzero winding, like the font's own fill). */
function spansAt(polys: Pt[][], y: number): [number, number][] {
  const xs: { x: number; w: number }[] = [];
  for (const poly of polys) {
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length];
      if ((p.y <= y && q.y > y) || (q.y <= y && p.y > y)) xs.push({ x: p.x + ((y - p.y) / (q.y - p.y)) * (q.x - p.x), w: q.y > p.y ? 1 : -1 });
    }
  }
  xs.sort((m, n) => m.x - n.x);
  const out: [number, number][] = [];
  let wind = 0, start = 0;
  for (const e of xs) {
    const was = wind; wind += e.w;
    if (was === 0 && wind !== 0) start = e.x;
    else if (was !== 0 && wind === 0) out.push([start, e.x]);
  }
  return out;
}

/** Fill rows for one letter, grouped into regions that can each be sewn back and forth without jumping. */
function fillRegions(polys: Pt[][]): Span[][] {
  let minY = Infinity, maxY = -Infinity;
  for (const p of polys) for (const q of p) { minY = Math.min(minY, q.y); maxY = Math.max(maxY, q.y); }
  const chains: { spans: Span[]; row: number }[] = [];
  let row = 0;
  for (let y = minY + DIGITIZE.rowSpacing / 2; y < maxY; y += DIGITIZE.rowSpacing, row++) {
    const used = new Set<number>();
    for (const [a, b] of spansAt(polys, y)) {
      if (b - a < DIGITIZE.minSpan) continue;
      const ci = chains.findIndex((c, i) => !used.has(i) && c.row === row - 1 && (() => { const l = c.spans[c.spans.length - 1]; return a < l.b && l.a < b; })());
      if (ci >= 0) { chains[ci].spans.push({ a, b, y }); chains[ci].row = row; used.add(ci); }
      else { chains.push({ spans: [{ a, b, y }], row }); used.add(chains.length - 1); }
    }
  }
  return chains.map((c) => c.spans);
}

/** Auto-digitizes lettering into a single-colour stitch pattern. */
export function digitize(L: Lettering, color: number, name: string): StitchPattern {
  const out: Stitch[] = [];
  const th = (DIGITIZE.angle * Math.PI) / 180, cos = Math.cos(th), sin = Math.sin(th);
  const rot = (p: Pt): Pt => ({ x: p.x * cos + p.y * sin, y: -p.x * sin + p.y * cos });
  const unrot = (p: Pt): Pt => ({ x: p.x * cos - p.y * sin, y: p.x * sin + p.y * cos });
  let at: Pt = { x: 0, y: 0 };
  const put = (p: Pt, cmd = STITCH) => { out.push([Math.round(p.x * 10), Math.round(p.y * 10), cmd]); at = p; };
  const tie = (p: Pt, toward: Pt) => {
    const d = Math.hypot(toward.x - p.x, toward.y - p.y) || 1, u = { x: ((toward.x - p.x) / d) * DIGITIZE.tie, y: ((toward.y - p.y) / d) * DIGITIZE.tie };
    put(p); put({ x: p.x + u.x, y: p.y + u.y }); put(p); put({ x: p.x + u.x, y: p.y + u.y }); put(p);
  };
  /** Moves to p: a stitch when close, otherwise tie off, trim and jump. Returns whether it jumped. */
  const travel = (p: Pt, next: Pt) => {
    const d = Math.hypot(p.x - at.x, p.y - at.y);
    if (out.length && d <= DIGITIZE.trimOver) { if (d > 0.05) runTo(p, DIGITIZE.runLength); return false; }
    if (out.length) { tie(at, { x: at.x - (p.x - at.x), y: at.y - (p.y - at.y) }); out.push([Math.round(at.x * 10), Math.round(at.y * 10), TRIM]); }
    out.push([Math.round(p.x * 10), Math.round(p.y * 10), JUMP]); at = p;
    tie(p, next);
    return true;
  };
  const runTo = (p: Pt, len: number) => {
    const d = Math.hypot(p.x - at.x, p.y - at.y), n = Math.max(1, Math.ceil(d / len)), from = at;
    for (let i = 1; i <= n; i++) put({ x: from.x + ((p.x - from.x) * i) / n, y: from.y + ((p.y - from.y) * i) / n });
  };

  let row = 0;
  for (const g of L.glyphs) {
    if (!g.contours.length) continue;
    // Underlay: a running stitch around each outline.
    for (const c of g.contours) {
      travel(c[0], c[1] ?? c[0]);
      for (let i = 1; i <= c.length; i++) {
        const q = c[i % c.length];
        if (Math.hypot(q.x - at.x, q.y - at.y) >= DIGITIZE.runLength || i === c.length) runTo(q, DIGITIZE.runLength);
      }
    }
    // Fill: rows back and forth across each region, stitch points staggered from row to row.
    const polys = g.contours.map((c) => c.map(rot));
    for (const region of fillRegions(polys)) {
      region.forEach((s, i) => {
        const fwd = i % 2 === 0;
        const a = fwd ? s.a : s.b, b = fwd ? s.b : s.a, len = Math.abs(b - a), dir = Math.sign(b - a);
        const start = unrot({ x: a, y: s.y });
        if (i === 0) travel(start, unrot({ x: a + dir * Math.min(len, DIGITIZE.maxStitch), y: s.y }));
        else runTo(start, DIGITIZE.runLength);
        const off = ((row++ % 3) / 3) * DIGITIZE.maxStitch;
        let last = 0;
        for (let x = off || DIGITIZE.maxStitch; x < len - 0.3; x += DIGITIZE.maxStitch) { put(unrot({ x: a + dir * x, y: s.y })); last = x; }
        // Never leave the row's last stitch longer than the maximum.
        if (len - last > DIGITIZE.maxStitch - 0.2) put(unrot({ x: a + dir * (last + (len - last) / 2), y: s.y }));
        put(unrot({ x: b, y: s.y }));
      });
    }
  }
  if (out.length) { tie(at, { x: at.x - 1, y: at.y }); out.push([Math.round(at.x * 10), Math.round(at.y * 10), TRIM]); }
  out.push([Math.round(at.x * 10), Math.round(at.y * 10), END]);
  return { stitches: out, colors: [color], name };
}

/** Bounds of a pattern, in 0.1 mm: [minX, minY, maxX, maxY]. */
export function bounds(p: StitchPattern): [number, number, number, number] {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y, cmd] of p.stitches) if (cmd === STITCH || cmd === JUMP) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return Number.isFinite(a) ? [a, b, c, d] : [0, 0, 0, 0];
}
