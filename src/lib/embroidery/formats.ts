// Embroidery machine file writers for a single-colour stitch pattern: DST (Tajima), JEF (Janome) and
// PES (Brother, version 1 with its PEC section). Ported from pyembroidery's writers (MIT licence) and checked
// against its readers in the tests.
import { COLOR_CHANGE, END, JUMP, STITCH, TRIM, bounds, type Stitch, type StitchPattern } from "./lettering";
import { JEF_THREADS, PEC_THREADS, nearestThread } from "./threads";

class Bytes {
  private a: number[] = [];
  get length() { return this.a.length; }
  u8(v: number) { this.a.push(v & 255); return this; }
  i8(v: number) { return this.u8(v < 0 ? v + 256 : v); }
  u16(v: number) { return this.u8(v).u8(v >> 8); }
  u24(v: number) { return this.u8(v).u8(v >> 8).u8(v >> 16); }
  u32(v: number) { return this.u8(v).u8(v >> 8).u8(v >> 16).u8(v >>> 24); }
  f32(v: number) { const b = new Uint8Array(new Float32Array([v]).buffer); b.forEach((x) => this.u8(x)); return this; }
  str(s: string) { for (const ch of Buffer.from(s, "utf8")) this.u8(ch); return this; }
  raw(b: ArrayLike<number>) { for (let i = 0; i < b.length; i++) this.u8(b[i]); return this; }
  set16(at: number, v: number) { this.a[at] = v & 255; this.a[at + 1] = (v >> 8) & 255; }
  set24(at: number, v: number) { this.a[at] = v & 255; this.a[at + 1] = (v >> 8) & 255; this.a[at + 2] = (v >> 16) & 255; }
  set32(at: number, v: number) { for (let i = 0; i < 4; i++) this.a[at + i] = (v >>> (8 * i)) & 255; }
  done() { return Uint8Array.from(this.a); }
}

/** Splits moves longer than a format allows into several (jumps stay jumps, stitches stay stitches). */
function limit(st: Stitch[], max: number): Stitch[] {
  const out: Stitch[] = [];
  let x = 0, y = 0;
  for (const s of st) {
    const [tx, ty, cmd] = s;
    if (cmd === STITCH || cmd === JUMP) {
      const n = Math.ceil(Math.max(Math.abs(tx - x), Math.abs(ty - y)) / max);
      for (let i = 1; i < n; i++) out.push([Math.round(x + ((tx - x) * i) / n), Math.round(y + ((ty - y) * i) / n), cmd]);
      x = tx; y = ty;
    }
    out.push(s);
  }
  return out;
}

const pad = (s: string, n: number) => (s + " ".repeat(n)).slice(0, n);
const num = (v: number, n: number) => String(Math.trunc(v)).padStart(n, " ");

// ------------------------------------------------------------------ DST

function dstRecord(x: number, y: number, flag: "stitch" | "jump" | "end"): number[] {
  if (flag === "end") return [0, 0, 0xf3];
  y = -y;
  const b2 = flag === "jump" ? 0x83 : 0x03;
  const steps: [number, number, "b0" | "b1" | "b2", number, number][] = [
    [40, 81, "b2", 0x04, 0x08], [13, 27, "b1", 0x04, 0x08], [4, 9, "b0", 0x04, 0x08], [1, 3, "b1", 0x01, 0x02], [0, 1, "b0", 0x01, 0x02],
  ];
  const ysteps: [number, number, "b0" | "b1" | "b2", number, number][] = [
    [40, 81, "b2", 0x20, 0x10], [13, 27, "b1", 0x20, 0x10], [4, 9, "b0", 0x20, 0x10], [1, 3, "b1", 0x80, 0x40], [0, 1, "b0", 0x80, 0x40],
  ];
  const b = { b0: 0, b1: 0, b2 };
  for (const [lim, unit, k, pos, neg] of steps) { if (x > lim) { b[k] |= pos; x -= unit; } if (x < -lim) { b[k] |= neg; x += unit; } }
  for (const [lim, unit, k, pos, neg] of ysteps) { if (y > lim) { b[k] |= pos; y -= unit; } if (y < -lim) { b[k] |= neg; y += unit; } }
  if (x !== 0 || y !== 0) throw new Error("DST move too long");
  return [b.b0, b.b1, b.b2];
}

export function writeDst(p: StitchPattern): Uint8Array {
  const st = limit(p.stitches, 121);
  const [minX, minY, maxX, maxY] = bounds(p);
  const last = st[st.length - 1] ?? [0, 0, END];
  const w = new Bytes();
  w.str(`LA:${pad(p.name.replace(/[^\x20-\x7e]/g, ""), 16)}\r`);
  w.str(`ST:${num(st.length, 7)}\r`).str(`CO:${num(p.colors.length - 1, 3)}\r`);
  w.str(`+X:${num(Math.abs(maxX), 5)}\r`).str(`-X:${num(Math.abs(minX), 5)}\r`).str(`+Y:${num(Math.abs(maxY), 5)}\r`).str(`-Y:${num(Math.abs(minY), 5)}\r`);
  const ax = last[0], ay = -last[1];
  w.str(`AX:${ax >= 0 ? "+" : "-"}${num(Math.abs(ax), 5)}\r`).str(`AY:${ay >= 0 ? "+" : "-"}${num(Math.abs(ay), 5)}\r`);
  w.str(`MX:+${num(0, 5)}\r`).str(`MY:+${num(0, 5)}\r`).str("PD:******\r");
  w.u8(0x1a);
  while (w.length < 512) w.u8(0x20);
  let xx = 0, yy = 0;
  for (const [x, y, cmd] of st) {
    const dx = x - xx, dy = y - yy;
    xx += dx; yy += dy;
    if (cmd === TRIM) { w.raw(dstRecord(2, 2, "jump")).raw(dstRecord(-4, -4, "jump")).raw(dstRecord(2, 2, "jump")); }
    else if (cmd === END) { w.raw(dstRecord(0, 0, "end")); break; }
    else if (cmd === STITCH || cmd === JUMP) w.raw(dstRecord(dx, dy, cmd === JUMP ? "jump" : "stitch"));
  }
  return w.done();
}

// ------------------------------------------------------------------ JEF

function jefHoop(w: number, h: number) {
  if (w < 500 && h < 500) return 1;
  if (w < 1260 && h < 1100) return 3;
  if (w < 1400 && h < 2000) return 2;
  if (w < 2000 && h < 2000) return 4;
  return 0;
}

export function writeJef(p: StitchPattern, date = new Date()): Uint8Array {
  const st = limit(p.stitches, 127);
  const colors = p.colors.length;
  const palette = p.colors.map((c) => nearestThread(JEF_THREADS, c));
  const w = new Bytes();
  w.u32(0x74 + colors * 8).u32(0x14);
  const z = (n: number) => String(n).padStart(2, "0");
  w.str(`${date.getUTCFullYear()}${z(date.getUTCMonth() + 1)}${z(date.getUTCDate())}${z(date.getUTCHours())}${z(date.getUTCMinutes())}${z(date.getUTCSeconds())}`).u8(0).u8(0);
  w.u32(colors);
  let points = 1;
  for (const [, , cmd] of st) { if (cmd === STITCH) points += 1; else if (cmd === JUMP || cmd === COLOR_CHANGE) points += 2; else if (cmd === END) break; }
  w.u32(points);
  const [minX, minY, maxX, maxY] = bounds(p);
  const dw = Math.round(maxX - minX), dh = Math.round(maxY - minY);
  w.u32(jefHoop(dw, dh));
  const hw = Math.round(dw / 2), hh = Math.round(dh / 2);
  w.u32(hw).u32(hh).u32(hw).u32(hh);
  for (const [ex, ey] of [[550, 550], [250, 250], [700, 1000], [700, 1000]]) {
    const x = ex - hw, y = ey - hh;
    if (Math.min(x, y) >= 0) w.u32(x).u32(y).u32(x).u32(y); else w.u32(-1).u32(-1).u32(-1).u32(-1);
  }
  for (const t of palette) w.u32(t);
  for (let i = 0; i < colors; i++) w.u32(0x0d);
  let xx = 0, yy = 0;
  for (const [x, y, cmd] of st) {
    const dx = x - xx, dy = y - yy;
    xx += dx; yy += dy;
    if (cmd === STITCH) w.i8(dx).i8(-dy);
    else if (cmd === COLOR_CHANGE) w.u8(0x80).u8(0x01).i8(dx).i8(-dy);
    else if (cmd === JUMP) w.u8(0x80).u8(0x02).i8(dx).i8(-dy);
    else if (cmd === END) break;
  }
  w.u8(0x80).u8(0x10);
  return w.done();
}

// ------------------------------------------------------------------ PES (version 1) and PEC

const PEC_BLANK = [0x00,0x00,0x00,0x00,0x00,0x00,0xf0,0xff,0xff,0xff,0xff,0x0f,0x08,0x00,0x00,0x00,0x00,0x10,0x04,0x00,0x00,0x00,0x00,0x20,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x02,0x00,0x00,0x00,0x00,0x40,0x04,0x00,0x00,0x00,0x00,0x20,0x08,0x00,0x00,0x00,0x00,0x10,0xf0,0xff,0xff,0xff,0xff,0x0f,0x00,0x00,0x00,0x00,0x00,0x00];

function pecGraphic(points: Stitch[], ext: [number, number, number, number], buffer: number): number[] {
  const g = [...PEC_BLANK], stride = 6, gw = stride * 8, gh = g.length / stride;
  const [l, t, r, b] = ext;
  const sx = (gw - buffer) / Math.max(1, r - l), sy = (gh - buffer) / Math.max(1, b - t), s = Math.min(sx, sy);
  const tx = -((r + l) / 2) * s + gw / 2, ty = -((b + t) / 2) * s + gh / 2;
  for (const [x, y] of points) {
    const px = Math.floor(x * s + tx), py = Math.floor(y * s + ty), i = py * stride + Math.floor(px / 8);
    if (px >= 0 && py >= 0 && i < g.length) g[i] |= 1 << (px % 8);
  }
  return g;
}

function pecValue(w: Bytes, v: number, long: boolean, flag = 0) {
  if (!long && v > -64 && v < 63) { w.u8(v & 0x7f); return; }
  let x = v & 0x0fff;
  x |= 0x8000 | (flag << 8);
  w.u8((x >> 8) & 255).u8(x & 255);
}

function writePec(w: Bytes, p: StitchPattern, st: Stitch[]) {
  const ext = bounds(p);
  w.str(`LA:${pad(p.name.slice(0, 8).replace(/[^\x20-\x7e]/g, ""), 16)}\r`);
  w.raw([0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0x20, 0xff, 0x00]).u8(6).u8(38);
  const idx = p.colors.map((c) => nearestThread(PEC_THREADS, c));
  w.raw(new Array(12).fill(0x20)).u8(idx.length - 1).raw(idx);
  for (let i = idx.length; i < 463; i++) w.u8(0x20);
  // Stitch block
  const start = w.length;
  w.u8(0).u8(0).u24(0).raw([0x31, 0xff, 0xf0]).u16(Math.round(ext[2] - ext[0])).u16(Math.round(ext[3] - ext[1])).u16(0x1e0).u16(0x1b0);
  let xx = 0, yy = 0, jumping = true, init = true;
  for (const [x, y, cmd] of st) {
    const dx = x - xx, dy = y - yy;
    xx += dx; yy += dy;
    if (cmd === STITCH) {
      if (jumping) { if (dx !== 0 && dy !== 0) { pecValue(w, 0, false); pecValue(w, 0, false); } jumping = false; }
      pecValue(w, dx, false); pecValue(w, dy, false);
    } else if (cmd === JUMP) {
      jumping = true;
      const flag = init ? 0x10 : 0x20;
      pecValue(w, dx, true, flag); pecValue(w, dy, true, flag);
    } else if (cmd === END) { w.u8(0xff); break; }
    init = false;
  }
  w.set24(start + 2, w.length - start);
  // Thumbnails: the whole design, then one per colour.
  const sts = st.filter((s) => s[2] === STITCH);
  w.raw(pecGraphic(sts, ext, 4));
  w.raw(pecGraphic(sts, ext, 5));
}

export function writePes(p: StitchPattern): Uint8Array {
  const st = limit(p.stitches, 2047);
  const ext = bounds(p);
  const cx = (ext[2] + ext[0]) / 2, cy = (ext[3] + ext[1]) / 2;
  const left = ext[0] - cx, top = ext[1] - cy, right = ext[2] - cx, bottom = ext[3] - cy;
  const w = new Bytes();
  w.str("#PES0001");
  const pecAt = w.length;
  w.u32(0);
  w.u16(1).u16(1).u16(1).u16(0xffff).u16(0);
  // CEmbOne: placement of the design in the hoop
  w.u16(7).str("CEmbOne");
  for (let i = 0; i < 8; i++) w.u16(0);
  const width = right - left, height = bottom - top;
  const tx = 350 + 1300 / 2 - width / 2, ty = 100 + height + 1800 / 2 - height / 2;
  w.f32(1).f32(0).f32(0).f32(1).f32(tx).f32(ty);
  w.u16(1).u16(0).u16(0).u16(Math.trunc(width)).u16(Math.trunc(height)).raw([0, 0, 0, 0, 0, 0, 0, 0]);
  const sectionsAt = w.length;
  w.u16(0).u16(0xffff).u16(0);
  // CSewSeg: the stitches as segments (runs of stitches, and jumps)
  w.u16(7).str("CSewSeg");
  const ax = left + cx, ay = bottom + cy;
  const chart = nearestThread(PEC_THREADS, p.colors[0] ?? 0);
  let section = 0, sx = 0, sy = 0, i = 0;
  const log: [number, number][] = [];
  let prevColor = -1, first = true;
  while (i < st.length) {
    const cmd = st[i][2];
    let j = i;
    while (j < st.length && st[j][2] === cmd) j++;
    const block = st.slice(i, j);
    i = j;
    let seg: [number, number][] = [], flag: number;
    if (cmd === JUMP) { const lp = block[block.length - 1]; seg = [[sx - ax, sy - ay], [lp[0] - ax, lp[1] - ay]]; flag = 1; }
    else if (cmd === STITCH) { for (const s of block) { sx = s[0]; sy = s[1]; seg.push([sx - ax, sy - ay]); } flag = 0; }
    else continue;
    if (!first) w.u16(0x8003);
    first = false;
    if (prevColor !== chart) { log.push([section, chart]); prevColor = chart; }
    w.u16(flag).u16(chart).u16(seg.length);
    for (const [x, y] of seg) w.u16(Math.trunc(x) & 0xffff).u16(Math.trunc(y) & 0xffff);
    section++;
  }
  w.u16(log.length);
  for (const [s, c] of log) w.u16(s).u16(c);
  w.set16(sectionsAt, section);
  w.u16(0).u16(0);
  w.set32(pecAt, w.length);
  writePec(w, p, st);
  return w.done();
}
