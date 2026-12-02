/**
 * Illustrated holiday backgrounds: a drawn border along the top of the page (bunting, garlands, hanging lanterns...)
 * and a scene along the bottom (pine trees, pumpkins, diyas, fireworks...), behind the form card.
 * Also holiday patterns for envelope liners.
 *
 * Everything is generated SVG in data: URLs (allowed by the CSP), repeating sideways so it fits any width.
 */

export type SceneKey =
  | "none" | "christmas" | "winter" | "hanukkah" | "kwanzaa" | "new-year" | "lunar-new-year" | "valentines"
  | "st-patricks" | "eid" | "easter" | "july-4" | "halloween" | "thanksgiving" | "diwali" | "birthday";

const svgUrl = (w: number, h: number, body: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`)}")`;

// ---------------------------------------------------------------- small drawn pieces (centred on 0,0)
const P = {
  star: (r: number, c: string) => {
    let d = "";
    for (let i = 0; i < 10; i++) { const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; d += `${i ? "L" : "M"}${(Math.cos(a) * rr).toFixed(1)} ${(Math.sin(a) * rr).toFixed(1)}`; }
    return `<path d='${d}Z' fill='${c}'/>`;
  },
  heart: (r: number, c: string) => `<path transform='scale(${(r / 12).toFixed(3)}) translate(-12 -12)' d='M12 21s-7.2-4.5-9.4-8.7C1 8.9 3 5 6.7 5c2 0 3.6 1.1 5.3 3.1C13.7 6.1 15.3 5 17.3 5 21 5 23 8.9 21.4 12.3 19.2 16.5 12 21 12 21z' fill='${c}'/>`,
  bauble: (r: number, c: string) => `<rect x='${-r * 0.3}' y='${-r * 1.35}' width='${r * 0.6}' height='${r * 0.4}' rx='1' fill='#C9A227'/><circle r='${r}' fill='${c}'/><circle cx='${-r * 0.35}' cy='${-r * 0.35}' r='${r * 0.28}' fill='#FFFFFF' fill-opacity='.45'/>`,
  snowflake: (r: number, c: string) => {
    let d = "";
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i, x = Math.cos(a) * r, y = Math.sin(a) * r, b = 0.55;
      const bx = Math.cos(a) * r * b, by = Math.sin(a) * r * b;
      d += `M0 0L${x.toFixed(1)} ${y.toFixed(1)}M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(a + 0.7) * r * 0.3).toFixed(1)} ${(by + Math.sin(a + 0.7) * r * 0.3).toFixed(1)}M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(a - 0.7) * r * 0.3).toFixed(1)} ${(by + Math.sin(a - 0.7) * r * 0.3).toFixed(1)}`;
    }
    return `<path d='${d}' stroke='${c}' stroke-width='${Math.max(1, r / 7).toFixed(1)}' stroke-linecap='round' fill='none'/>`;
  },
  lantern: (r: number, c: string) => `<circle r='${r * 1.5}' fill='${c}' fill-opacity='.18'/><rect x='${-r * 0.75}' y='${-r}' width='${r * 1.5}' height='${r * 2}' rx='${r * 0.7}' fill='${c}'/><rect x='${-r * 0.45}' y='${-r * 1.2}' width='${r * 0.9}' height='${r * 0.3}' rx='1' fill='#00000066'/><rect x='${-r * 0.45}' y='${r * 0.9}' width='${r * 0.9}' height='${r * 0.3}' rx='1' fill='#00000066'/><path d='M0 ${r * 1.2}v${r * 0.6}' stroke='#C9A227' stroke-width='1.2'/>`,
  crescent: (r: number, c: string) => `<path d='M${r * 0.3} ${-r}A${r} ${r} 0 1 0 ${r * 0.3} ${r}A${r * 0.78} ${r * 0.78} 0 1 1 ${r * 0.3} ${-r}Z' fill='${c}'/>`,
  leaf: (r: number, c: string) => `<path transform='scale(${(r / 12).toFixed(3)}) translate(-12 -12)' d='M12 1.5C5.5 6 3.8 12.5 6 18c1.2 2.4 3.3 3.7 6 4.5 2.7-.8 4.8-2.1 6-4.5 2.2-5.5.5-12-6-16.5z' fill='${c}'/><path d='M0 ${-r * 0.8}V${r * 0.9}' stroke='#00000033' stroke-width='1'/>`,
  shamrock: (r: number, c: string) => `<g fill='${c}'><circle cx='0' cy='${-r * 0.45}' r='${r * 0.42}'/><circle cx='${-r * 0.42}' cy='${r * 0.05}' r='${r * 0.42}'/><circle cx='${r * 0.42}' cy='${r * 0.05}' r='${r * 0.42}'/></g><path d='M0 ${r * 0.2}Q${r * 0.15} ${r * 0.8} ${r * 0.45} ${r * 1.1}' stroke='${c}' stroke-width='${(r / 6).toFixed(1)}' fill='none'/>`,
  bat: (r: number, c: string) => `<path transform='scale(${(r / 12).toFixed(3)}) translate(-12 -12)' d='M12 9.5c-.7-1.5-1.9-2-1.9-2s.5 1.5-.3 2.4C8.2 8 4.6 8 2 10.4c2 0 3.6 1.8 3.8 3.8 1-1 2.7-1.1 3.6-.1.9-1 1.7-1 2.6.4.9-1.4 1.7-1.4 2.6-.4.9-1 2.6-.9 3.6.1.2-2 1.8-3.8 3.8-3.8C19.4 8 15.8 8 14.2 9.9c-.8-.9-.3-2.4-.3-2.4s-1.2.5-1.9 2z' fill='${c}'/>`,
  balloon: (r: number, c: string) => `<ellipse rx='${r * 0.8}' ry='${r}' fill='${c}'/><ellipse cx='${-r * 0.28}' cy='${-r * 0.35}' rx='${r * 0.18}' ry='${r * 0.3}' fill='#FFFFFF' fill-opacity='.45'/><path d='M0 ${r}l${-r * 0.12} ${r * 0.2}h${r * 0.24}z' fill='${c}'/><path d='M0 ${r * 1.2}c${-r * 0.3} ${r * 0.6} ${r * 0.3} ${r * 1.1} 0 ${r * 1.8}' stroke='#00000044' stroke-width='1' fill='none'/>`,
  // Standing things (base at 0,0, growing upward)
  pine: (h: number, c: string, snow = false) => {
    const w = h * 0.62;
    return `<rect x='${-h * 0.05}' y='${-h * 0.14}' width='${h * 0.1}' height='${h * 0.14}' fill='#5B3A1E'/>`
      + [0, 1, 2].map((i) => { const top = -h + i * h * 0.24, bw = w * (0.55 + i * 0.22), base = top + h * 0.42; return `<path d='M0 ${top.toFixed(1)}L${(bw / 2).toFixed(1)} ${base.toFixed(1)}H${(-bw / 2).toFixed(1)}Z' fill='${c}'/>${snow ? `<path d='M0 ${top.toFixed(1)}L${(bw / 5).toFixed(1)} ${(top + h * 0.14).toFixed(1)}H${(-bw / 5).toFixed(1)}Z' fill='#FFFFFF' fill-opacity='.9'/>` : ""}`; }).join("");
  },
  gift: (s: number, c: string, ribbon: string) => `<rect x='${-s / 2}' y='${-s}' width='${s}' height='${s}' rx='2' fill='${c}'/><rect x='${-s * 0.08}' y='${-s}' width='${s * 0.16}' height='${s}' fill='${ribbon}'/><rect x='${-s / 2}' y='${-s * 0.62}' width='${s}' height='${s * 0.14}' fill='${ribbon}'/><path d='M0 ${-s}c${-s * 0.3} ${-s * 0.35} ${-s * 0.45} ${s * 0.05} 0 0c${s * 0.3} ${-s * 0.35} ${s * 0.45} ${s * 0.05} 0 0' stroke='${ribbon}' stroke-width='${(s / 9).toFixed(1)}' fill='none'/>`,
  pumpkin: (s: number, c: string) => `<ellipse cx='${-s * 0.28}' cy='${-s * 0.42}' rx='${s * 0.32}' ry='${s * 0.42}' fill='${c}'/><ellipse cx='${s * 0.28}' cy='${-s * 0.42}' rx='${s * 0.32}' ry='${s * 0.42}' fill='${c}'/><ellipse cx='0' cy='${-s * 0.42}' rx='${s * 0.34}' ry='${s * 0.44}' fill='${c}' stroke='#00000022' stroke-width='1.2'/><path d='M0 ${-s * 0.84}q${s * 0.04} ${-s * 0.2} ${s * 0.16} ${-s * 0.24}' stroke='#3F6B2A' stroke-width='${(s / 10).toFixed(1)}' fill='none' stroke-linecap='round'/>`,
  egg: (s: number, c: string, stripe: string) => `<ellipse cx='0' cy='${-s * 0.6}' rx='${s * 0.42}' ry='${s * 0.6}' fill='${c}'/><path d='M${-s * 0.4} ${-s * 0.62}q${s * 0.2} ${-s * 0.12} ${s * 0.4} 0t${s * 0.4} 0' stroke='${stripe}' stroke-width='${(s / 9).toFixed(1)}' fill='none'/>`,
  diya: (s: number, c: string) => `<ellipse cx='0' cy='${-s * 0.95}' rx='${s * 0.14}' ry='${s * 0.3}' fill='#FFC93C'/><ellipse cx='0' cy='${-s * 0.9}' rx='${s * 0.06}' ry='${s * 0.14}' fill='#FFF3B0'/><circle cx='0' cy='${-s * 0.9}' r='${s * 0.45}' fill='#FFC93C' fill-opacity='.18'/><path d='M${-s * 0.55} ${-s * 0.5}Q0 ${s * 0.1} ${s * 0.55} ${-s * 0.5}Z' fill='${c}'/><path d='M${-s * 0.4} ${-s * 0.42}h${s * 0.8}' stroke='#FFFFFF' stroke-opacity='.5' stroke-width='1.5' stroke-dasharray='2 3'/>`,
  candle: (h: number, c: string) => `<rect x='-3.5' y='${-h}' width='7' height='${h}' rx='1.5' fill='${c}'/><ellipse cx='0' cy='${-h - 7}' rx='3' ry='6' fill='#FFC93C'/><circle cx='0' cy='${-h - 6}' r='9' fill='#FFC93C' fill-opacity='.15'/>`,
  burst: (r: number, c: string) => {
    let d = "";
    for (let i = 0; i < 12; i++) { const a = (Math.PI / 6) * i; d += `M${(Math.cos(a) * r * 0.3).toFixed(1)} ${(Math.sin(a) * r * 0.3).toFixed(1)}L${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }
    return `<path d='${d}' stroke='${c}' stroke-width='2.2' stroke-linecap='round'/>` + [0, 2, 4, 6, 8, 10].map((i) => { const a = (Math.PI / 6) * i + 0.26; return `<circle cx='${(Math.cos(a) * r * 1.15).toFixed(1)}' cy='${(Math.sin(a) * r * 1.15).toFixed(1)}' r='1.8' fill='${c}'/>`; }).join("");
  },
  dome: (h: number, c: string) => `<path d='M${-h * 0.42} 0V${-h * 0.45}Q${-h * 0.42} ${-h * 0.95} 0 ${-h}Q${h * 0.42} ${-h * 0.95} ${h * 0.42} ${-h * 0.45}V0Z' fill='${c}'/><path d='M0 ${-h}v${-h * 0.18}' stroke='${c}' stroke-width='2'/>`,
  minaret: (h: number, c: string) => `<rect x='${-h * 0.07}' y='${-h}' width='${h * 0.14}' height='${h}' fill='${c}'/><path d='M${-h * 0.1} ${-h}L0 ${-h * 1.15}L${h * 0.1} ${-h}Z' fill='${c}'/>`,
  grass: (w: number, c: string) => { let d = ""; for (let x = 0; x < w; x += 6) d += `M${x} 0q2 -9 ${x % 12 ? 1 : 4} -14`; return `<path d='${d}' stroke='${c}' stroke-width='2' fill='none'/>`; },
};

// ---------------------------------------------------------------- strips (each tile repeats sideways)
type Strip = { url: string; w: number; h: number };

/** Pennant bunting on a swag of string. */
function bunting(colors: string[], w = 240, h = 74): Strip {
  const n = 6, sag = 22;
  let b = `<path d='M0 6Q${w / 2} ${6 + sag * 2} ${w} 6' stroke='#00000055' stroke-width='1.6' fill='none'/>`;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = w * t, y = 6 + sag * 4 * t * (1 - t) * 1, s = 22;
    b += `<path d='M${(x - s / 2).toFixed(1)} ${y.toFixed(1)}L${(x + s / 2).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y + s * 1.25).toFixed(1)}Z' fill='${colors[i % colors.length]}'/>`;
  }
  return { url: svgUrl(w, h, b), w, h };
}

/** A green swag garland with baubles (or another hanging piece) at the low points. */
function garland(green: string, hang: (i: number) => string, w = 260, h = 84): Strip {
  let b = "";
  for (let k = 0; k < 2; k++) {
    const x0 = (w / 2) * k;
    b += `<path d='M${x0} 8Q${x0 + w / 4} 44 ${x0 + w / 2} 8' stroke='${green}' stroke-width='11' fill='none' stroke-linecap='round'/>`;
    b += `<path d='M${x0} 8Q${x0 + w / 4} 44 ${x0 + w / 2} 8' stroke='#FFFFFF' stroke-opacity='.18' stroke-width='2' stroke-dasharray='3 5' fill='none'/>`;
    b += `<g transform='translate(${x0 + w / 4} 44)'>${hang(k)}</g>`;
  }
  return { url: svgUrl(w, h, b), w, h };
}

/** Pieces hanging on strings of different lengths from the top edge. */
function hanging(pieces: ((i: number) => string)[], w = 240, h = 110, lens = [34, 62, 46, 76]): Strip {
  let b = "";
  const n = lens.length;
  for (let i = 0; i < n; i++) {
    const x = (w / n) * (i + 0.5), L = lens[i];
    b += `<path d='M${x} 0V${L}' stroke='#00000040' stroke-width='1.2'/><g transform='translate(${x} ${L + 12})'>${pieces[i % pieces.length](i)}</g>`;
  }
  return { url: svgUrl(w, h, b), w, h };
}

/** A ground line (hill) with standing pieces along the bottom edge. */
function ground(fill: string, pieces: [x: number, svg: string][], w = 320, h = 120, extra = ""): Strip {
  const g = `<path d='M0 ${h - 22}Q${w / 4} ${h - 34} ${w / 2} ${h - 24}T${w} ${h - 22}V${h}H0Z' fill='${fill}'/>`;
  const items = pieces.map(([x, s]) => `<g transform='translate(${x} ${h - 22})'>${s}</g>`).join("");
  return { url: svgUrl(w, h, extra + items + g), w, h };
}

/** Free-floating pieces (fireworks, stars...) across a strip. */
function sky(pieces: [x: number, y: number, svg: string][], w = 300, h = 110): Strip {
  return { url: svgUrl(w, h, pieces.map(([x, y, s]) => `<g transform='translate(${x} ${y})'>${s}</g>`).join("")), w, h };
}

export const SCENES: Record<Exclude<SceneKey, "none">, { name: string; top: () => Strip; bottom: () => Strip }> = {
  christmas: {
    name: "Christmas garland and trees",
    top: () => garland("#1F6B3A", (i) => P.bauble(9, i ? "#D4AF37" : "#C8242F")),
    bottom: () => ground("#FFFFFF", [[40, P.pine(86, "#1F6B3A", true)], [96, P.gift(26, "#C8242F", "#F5D27A")], [150, P.pine(64, "#2E7D4A", true)], [212, P.gift(20, "#D4AF37", "#C8242F")], [268, P.pine(96, "#1A5E33", true)]]),
  },
  winter: {
    name: "Snowflakes and snowy pines",
    top: () => hanging([() => P.snowflake(12, "#FFFFFF"), () => P.snowflake(9, "#CFE6FF")], 240, 110, [30, 58, 42, 70]),
    bottom: () => ground("#F4F9FF", [[34, P.pine(70, "#2C5C7A", true)], [84, P.pine(100, "#244E69", true)], [170, P.pine(60, "#2C5C7A", true)], [248, P.pine(88, "#244E69", true)]]),
  },
  hanukkah: {
    name: "Stars and candles",
    top: () => hanging([() => P.star(11, "#F5C542"), () => P.star(9, "#FFFFFF"), () => P.star(10, "#BFD4FF")]),
    bottom: () => ground("#0F2552", [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => [60 + i * 24, P.candle(i === 4 ? 46 : 34, i === 4 ? "#F5C542" : "#BFD4FF")] as [number, string]), 340, 120),
  },
  kwanzaa: {
    name: "Bunting and candles",
    top: () => bunting(["#B3261E", "#1A1A1A", "#1E7B34"]),
    bottom: () => ground("#3A2414", [0, 1, 2, 3, 4, 5, 6].map((i) => [100 + i * 22, P.candle(40, i < 3 ? "#B3261E" : i === 3 ? "#1A1A1A" : "#1E7B34")] as [number, string]), 360, 120),
  },
  "new-year": {
    name: "Streamers and fireworks",
    top: () => bunting(["#E7C25B", "#FFFFFF", "#C9A227"], 220, 70),
    bottom: () => sky([[50, 50, P.burst(26, "#E7C25B")], [150, 70, P.burst(18, "#FFFFFF")], [240, 44, P.burst(30, "#F5D27A")]], 300, 120),
  },
  "lunar-new-year": {
    name: "Hanging lanterns",
    top: () => hanging([() => P.lantern(13, "#E63B2E"), () => P.lantern(11, "#F59E2E"), () => P.lantern(14, "#E63B2E")], 260, 130, [30, 64, 44, 80]),
    bottom: () => sky([[60, 80, P.burst(20, "#F5C542")], [200, 66, P.burst(26, "#F59E2E")]], 280, 120),
  },
  valentines: {
    name: "Heart garland",
    top: () => hanging([() => P.heart(12, "#E0244F"), () => P.heart(9, "#FF9DB5"), () => P.heart(11, "#FF5C8A")]),
    bottom: () => ground("#FFD3DE", [[40, P.heart(16, "#E0244F")], [120, P.heart(11, "#FF5C8A")], [190, P.heart(18, "#E0244F")], [260, P.heart(10, "#FF9DB5")]].map(([x, s]) => [x as number, `<g transform='translate(0 -18)'>${s}</g>`] as [number, string])),
  },
  "st-patricks": {
    name: "Shamrocks and green hills",
    top: () => hanging([() => P.shamrock(12, "#2BB25F"), () => P.shamrock(10, "#7EE0A1")]),
    bottom: () => ground("#2E8B4E", [[50, P.shamrock(16, "#7EE0A1")], [160, P.shamrock(12, "#B8F0C9")], [250, P.shamrock(18, "#7EE0A1")]].map(([x, s]) => [x as number, `<g transform='translate(0 -20)'>${s}</g>`] as [number, string])),
  },
  eid: {
    name: "Lanterns, moon and domes",
    top: () => hanging([() => P.lantern(12, "#C99A2E"), () => P.crescent(12, "#F5D27A"), () => P.star(9, "#FFFFFF")], 240, 120),
    bottom: () => ground("#0A2C2E", [[60, P.minaret(80, "#0A2C2E")], [130, P.dome(70, "#0A2C2E")], [210, P.dome(48, "#0A2C2E")], [262, P.minaret(64, "#0A2C2E")]], 320, 120),
  },
  easter: {
    name: "Pastel bunting and eggs",
    top: () => bunting(["#F7B6C8", "#B9E4C9", "#FFE29A", "#C9B6F2"]),
    bottom: () => ground("#8FD18F", [[50, P.egg(30, "#F7B6C8", "#FFFFFF")], [120, P.egg(24, "#C9B6F2", "#FFE29A")], [200, P.egg(32, "#FFE29A", "#F49AB4")], [270, P.egg(22, "#B9E4C9", "#FFFFFF")]], 320, 110, `<g transform='translate(0 88)'>${P.grass(320, "#6BBF6B")}</g>`),
  },
  "july-4": {
    name: "Flag bunting and fireworks",
    top: () => bunting(["#C1121F", "#FFFFFF", "#1D3E8C"]),
    bottom: () => sky([[56, 52, P.burst(26, "#E63946")], [150, 74, P.burst(20, "#FFFFFF")], [244, 46, P.burst(28, "#8FB8FF")]], 300, 120),
  },
  halloween: {
    name: "Bats and pumpkins",
    top: () => hanging([() => P.bat(16, "#1B1426"), () => P.bat(12, "#3A2A4D")], 240, 100, [24, 50, 34, 62]),
    bottom: () => ground("#1B1426", [[50, P.pumpkin(40, "#F07A1A")], [120, P.pumpkin(28, "#E8681A")], [210, P.pumpkin(46, "#F58A2A")], [280, P.pumpkin(24, "#E8681A")]], 330, 110),
  },
  thanksgiving: {
    name: "Leaf garland and pumpkins",
    top: () => hanging([() => P.leaf(12, "#D9622B"), () => P.leaf(10, "#E8A33A"), () => P.leaf(11, "#B8402A")]),
    bottom: () => ground("#6B3A1E", [[46, P.pumpkin(36, "#D9622B")], [120, P.leaf(14, "#E8A33A")], [196, P.pumpkin(44, "#C2571A")], [276, P.pumpkin(26, "#E8A33A")]], 330, 110),
  },
  diwali: {
    name: "Lanterns and diyas",
    top: () => hanging([() => P.lantern(12, "#F28C28"), () => P.lantern(11, "#FF5C8A"), () => P.lantern(13, "#F5C542")], 260, 120),
    bottom: () => ground("#2A0B3B", [0, 1, 2, 3, 4].map((i) => [36 + i * 62, P.diya(30, ["#C2571A", "#9B2D6B", "#C99A2E"][i % 3])] as [number, string]), 320, 110),
  },
  birthday: {
    name: "Party bunting and balloons",
    top: () => bunting(["#FF4F7B", "#FFC83D", "#3DB2FF", "#8B5CF6", "#5BD08A"]),
    bottom: () => sky([[40, 40, P.balloon(18, "#FF5C8A")], [104, 52, P.balloon(15, "#3DB2FF")], [176, 36, P.balloon(20, "#FFC83D")], [250, 50, P.balloon(16, "#8B5CF6")]], 300, 120),
  },
};
export const SCENE_KEYS = ["none", ...Object.keys(SCENES)] as SceneKey[];
export const isSceneKey = (v: unknown): v is SceneKey => typeof v === "string" && (SCENE_KEYS as string[]).includes(v);

/** CSS for a form's holiday scene: `.qf-scene-t` (top border) and `.qf-scene-b` (bottom scene) inside W. */
export function sceneCss(W: string, key: SceneKey): string {
  if (key === "none") return "";
  const s = SCENES[key], t = s.top(), b = s.bottom();
  return `${W} .qf-scene-t{height:${t.h}px;background-image:${t.url};background-size:${t.w}px ${t.h}px}`
    + `${W} .qf-scene-b{height:${b.h}px;background-image:${b.url};background-size:${b.w}px ${b.h}px}`
    + `${W}.has-scene .qf-main{padding-top:${Math.round(t.h * 0.7)}px;padding-bottom:${b.h + 20}px}`;
}

/** A small preview of a scene (top and bottom strips) for the builder. */
export function scenePreview(key: SceneKey): { top: string; bottom: string } | null {
  if (key === "none") return null;
  const s = SCENES[key];
  return { top: s.top().url, bottom: s.bottom().url };
}

// ---------------------------------------------------------------- holiday envelope liner patterns
export const HOLIDAY_LINERS = ["snowflakes", "holly", "stars", "hearts", "leaves", "pumpkins", "shamrocks", "lanterns", "confetti"] as const;
export type HolidayLiner = (typeof HOLIDAY_LINERS)[number];

/** A holiday pattern tile (liner or envelope paper), in one ink colour at the given opacity. */
export function holidayLinerUrl(p: string, c = "#FFFFFF", op = 0.5): { url: string; size: number } | null {
  const S = 44;
  let b = "";
  const at = (x: number, y: number, s: string, rot = 0) => `<g transform='translate(${x} ${y}) rotate(${rot})' opacity='${op}'>${s}</g>`;
  switch (p) {
    case "snowflakes": b = at(11, 11, P.snowflake(7, c)) + at(33, 31, P.snowflake(5, c)); break;
    case "holly": b = at(12, 12, P.leaf(7, c), -35) + at(20, 12, P.leaf(7, c), 35) + `<circle cx='16' cy='17' r='2.6' fill='${c}' opacity='${op}'/>` + at(34, 34, P.leaf(5, c), 20); break;
    case "stars": b = at(11, 12, P.star(6, c)) + at(33, 32, P.star(4.5, c)); break;
    case "hearts": b = at(11, 12, P.heart(6, c)) + at(33, 32, P.heart(4.5, c)); break;
    case "leaves": b = at(11, 12, P.leaf(7, c), -30) + at(33, 32, P.leaf(6, c), 40); break;
    case "pumpkins": b = at(12, 18, P.pumpkin(13, c)) + at(34, 38, P.pumpkin(9, c)); break;
    case "shamrocks": b = at(11, 11, P.shamrock(7, c)) + at(33, 31, P.shamrock(5, c)); break;
    case "lanterns": b = at(12, 13, P.lantern(5, c)) + at(33, 32, P.lantern(4, c)); break;
    case "confetti": b = [[6, 8, 20], [26, 5, -30], [38, 22, 60], [14, 30, -10], [30, 38, 35], [4, 40, 80]].map(([x, y, r]) => `<rect x='${x}' y='${y}' width='7' height='3' rx='.8' fill='${c}' opacity='${op}' transform='rotate(${r} ${x + 3.5} ${y + 1.5})'/>`).join(""); break;
    default: return null;
  }
  return { url: svgUrl(S, S, b), size: S };
}
