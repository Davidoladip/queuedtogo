import { describe, expect, it } from "vitest";
import { lettering, digitize, letteringSvg, bounds, STITCH, JUMP, TRIM, END } from "./lettering";
import { writeDst, writeJef, writePes } from "./formats";
import { orderLettering, letteringFileName } from "./order";
import { normalizeMockup, mockChoice, MOCK_DEFAULT } from "@/lib/design/mockup";
import { showcaseByKey } from "@/lib/samples/showcase";
import type { Answer } from "@/lib/submission";

const holiday = () => showcaseByKey("holiday")!.build();
const field = (f: ReturnType<typeof holiday>, label: string) => f.fields.find((x) => x.label === label)!;

describe("mock-up settings", () => {
  it("are cleaned and clamped", () => {
    const m = normalizeMockup({ on: true, items: "bad id!", boxes: { 0: { x: -5, y: 50, w: 500, h: 10, r: 300 }, nope: {} }, font: "comic", color: "red", look: "neon", mm: 999 }, () => null)!;
    expect(m.items).toBeNull();
    expect(m.boxes).toEqual({ 0: { x: 0, y: 50, w: 100, h: 10, r: 90 } });
    expect(m.font).toBe(MOCK_DEFAULT.font);
    expect(m.color).toBe(MOCK_DEFAULT.color);
    expect(m.look).toBe("thread");
    expect(m.mm).toBe(150);
  });
  it("follow the customer's item and colour answers", () => {
    const f = holiday();
    const mk = field(f, "Name to add").config.mockup!;
    const pick = mockChoice(f, mk, { text: "Maya", item: "Knit stocking", font: null, color: "Berry red (#C8382E)" });
    expect(pick.item?.label).toBe("Knit stocking");
    expect(pick.color).toBe("#C8382E");
    expect(pick.font).toBe("greatvibes");
  });
  it("use the font each font button is styled with, unless set", () => {
    const f = holiday();
    const name = field(f, "Name to add"), gift = field(f, "Gift wrap");
    gift.config.optMeta = [{ art: null, swatches: null, style: { font: "graduate" } }, { art: null, swatches: null, style: {} }];
    name.config.mockup = { ...name.config.mockup!, fontFrom: gift.id, fontMap: [] };
    expect(mockChoice(f, name.config.mockup, { text: "x", item: null, font: "Yes, wrap it", color: null }).font).toBe("graduate");
    name.config.mockup.fontMap = ["baskerville"];
    expect(mockChoice(f, name.config.mockup, { text: "x", item: null, font: "Yes, wrap it", color: null }).font).toBe("baskerville");
    expect(mockChoice(f, name.config.mockup, { text: "x", item: null, font: "No thanks", color: null }).font).toBe("greatvibes");
  });
});

describe("order lettering", () => {
  it("is worked out from an order's answers", () => {
    const f = holiday();
    const a: Record<string, Answer> = {
      [field(f, "Keepsake").id]: { label: "Keepsake", type: "choice", value: "Enamel mug" },
      [field(f, "Name to add").id]: { label: "Name to add", type: "short", value: "  Grandpa " },
      [field(f, "Lettering colour").id]: { label: "Lettering colour", type: "colors", value: "Pine (#1E4D3A)" },
    };
    expect(orderLettering(f, a)).toEqual([{ fieldId: field(f, "Name to add").id, label: "Name to add", text: "Grandpa", font: "greatvibes", fontLabel: expect.stringContaining("Great Vibes"), color: "#1E4D3A", mm: 20, item: "Enamel mug" }]);
  });
  it("uses an item's fixed colour over the customer's pick, on that item only", () => {
    const f = holiday();
    const name = field(f, "Name to add"), keep = field(f, "Keepsake");
    const mug = String(keep.options.indexOf("Enamel mug"));
    name.config.mockup = { ...name.config.mockup!, itemColor: { [mug]: "#FFFFFF" } };
    const answers = (item: string): Record<string, Answer> => ({
      [name.id]: { label: "Name to add", type: "short", value: "Ava" },
      [keep.id]: { label: "Keepsake", type: "choice", value: item },
      [field(f, "Lettering colour").id]: { label: "Lettering colour", type: "colors", value: "Pine (#1E4D3A)" },
    });
    expect(orderLettering(f, answers("Enamel mug"))[0].color).toBe("#FFFFFF");
    expect(orderLettering(f, answers("Knit stocking"))[0].color).toBe("#1E4D3A");
  });
  it("follows a tick-box font question (first ticked)", () => {
    const f = holiday();
    const name = field(f, "Name to add");
    const fq = { ...field(f, "Name to add"), id: "fontq", type: "multi", label: "Font", options: ["SCRIPT", "SERIF"], config: {} } as typeof name;
    f.fields.push(fq);
    name.config.mockup = { ...name.config.mockup!, fontFrom: "fontq", fontMap: ["greatvibes", "baskerville"] };
    const a: Record<string, Answer> = {
      [name.id]: { label: "Name to add", type: "short", value: "Ava" },
      fontq: { label: "Font", type: "multi", value: ["SERIF"] },
    };
    expect(orderLettering(f, a)[0].font).toBe("baskerville");
  });
  it("skips empty personalization", () => {
    expect(orderLettering(holiday(), {})).toEqual([]);
  });
  it("names files safely", () => {
    expect(letteringFileName(1087, "E.A.O ❤")).toBe("QTG-1087-E-A-O");
    expect(letteringFileName(5, "❤")).toBe("QTG-5-lettering");
  });
});

describe("lettering and stitch files", () => {
  const L = lettering("EAO", "baskerville", 25);
  const p = digitize(L, 0xc62828, "QTG-1-EAO");
  it("sizes capitals to the set height and centres the design", () => {
    expect(L.maxY - L.minY).toBeGreaterThan(24);
    expect(L.maxY - L.minY).toBeLessThan(28);
    expect(Math.abs(L.maxX + L.minX)).toBeLessThan(0.01);
  });
  it("draws an SVG in millimetres with the thread colour", () => {
    const svg = letteringSvg(L, "#C62828", 'A "quote" <b>');
    expect(svg).toMatch(/width="[\d.]+mm"/);
    expect(svg).toContain('fill="#C62828"');
    expect(svg).toContain("&quot;quote&quot; &lt;b&gt;");
  });
  it("digitizes into short stitches, jumps between letters and a single end", () => {
    const sts = p.stitches;
    expect(sts.filter((s) => s[2] === STITCH).length).toBeGreaterThan(500);
    expect(sts.filter((s) => s[2] === JUMP).length).toBeGreaterThanOrEqual(3);
    expect(sts.filter((s) => s[2] === TRIM).length).toBeGreaterThanOrEqual(3);
    expect(sts[sts.length - 1][2]).toBe(END);
    let px = 0, py = 0, longest = 0;
    for (const [x, y, c] of sts) { if (c === STITCH) longest = Math.max(longest, Math.hypot(x - px, y - py)); if (c === STITCH || c === JUMP) { px = x; py = y; } }
    expect(longest).toBeLessThanOrEqual(36);
    const [a, b, c, d] = bounds(p);
    expect(c - a).toBeGreaterThan(700);
    expect(d - b).toBeGreaterThan(240);
  });
  it("writes a DST with a 512-byte header and an end record", () => {
    const f = writeDst(p);
    expect(Buffer.from(f.slice(0, 3)).toString()).toBe("LA:");
    expect(f[511]).toBe(0x20);
    expect((f.length - 512) % 3).toBe(0);
    expect([...f.slice(-3)]).toEqual([0, 0, 0xf3]);
  });
  it("writes a JEF with its header, thread and end code", () => {
    const f = writeJef(p, new Date(Date.UTC(2026, 0, 2, 3, 4, 5)));
    const v = new DataView(f.buffer);
    expect(v.getUint32(0, true)).toBe(0x74 + 8);
    expect(Buffer.from(f.slice(8, 22)).toString()).toBe("20260102030405");
    expect([...f.slice(-2)]).toEqual([0x80, 0x10]);
  });
  it("writes a PES whose PEC section is where the header says", () => {
    const f = writePes(p);
    expect(Buffer.from(f.slice(0, 8)).toString()).toBe("#PES0001");
    const pec = new DataView(f.buffer).getUint32(8, true);
    expect(Buffer.from(f.slice(pec, pec + 3)).toString()).toBe("LA:");
  });
  it("handles fonts it doesn't know and empty text", () => {
    expect(lettering("AB", "not-a-font", 10).glyphs.length).toBe(2);
    const e = lettering("   ", "baskerville", 10);
    expect(e.glyphs.length).toBe(0);
    expect(digitize(e, 0, "x").stitches).toEqual([[0, 0, END]]);
  });
});
