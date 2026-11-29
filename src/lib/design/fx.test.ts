import { describe, expect, it } from "vitest";
import { contrast } from "./color";
import { designCss, normalizeDesign } from "./engine";
import { FX, FX_KINDS, HOLIDAYS, fxCss, fxTile, normalizeFx } from "./fx";
import { sampleForm } from "@/app/dev/sample";

describe("animated backgrounds", () => {
  it("normalises settings, filling in the effect's own colours", () => {
    expect(normalizeFx(undefined).kind).toBe("none");
    expect(normalizeFx({ kind: "lava" }).kind).toBe("none");
    const s = normalizeFx({ kind: "snow", amount: "huge", speed: "warp" });
    expect(s).toEqual({ kind: "snow", colors: FX.snow.colors, amount: "medium", speed: "normal" });
    expect(normalizeFx({ kind: "confetti", colors: ["#123456", "nope", "#ABCDEF", "#111111", "#222222", "#333333"] }).colors).toEqual(["#123456", "#ABCDEF", "#111111", "#222222"]);
    expect(normalizeDesign({}).fx.kind).toBe("none");
    expect(normalizeDesign({ fx: { kind: "hearts" } }).fx.kind).toBe("hearts");
  });

  it("draws every effect as safe SVG tiles, the same every time", () => {
    for (const k of FX_KINDS.filter((k) => k !== "none")) {
      const fx = normalizeFx({ kind: k });
      const t = fxTile(fx, 1)!;
      expect(t).toMatch(/^url\("data:image\/svg\+xml,/);
      expect(t).not.toMatch(/<|>|"\)./); // encoded, and nothing after the closing url()
      expect(fxTile(fx, 1)).toBe(t);
    }
    expect(fxTile(normalizeFx({ kind: "none" }), 0)).toBeNull();
  });

  it("moves each layer by whole tiles so the loop is seamless", () => {
    for (const k of FX_KINDS.filter((k) => k !== "none")) {
      const css = fxCss(".w", normalizeFx({ kind: k }));
      const moves = [...css.matchAll(/@keyframes qfx-[a-z]+-(\d)\{to\{transform:translate3d\((-?\d+)px,(-?\d+)px,0\)\}\}/g)];
      expect(moves.length, k).toBe(3);
      for (const [, layer, dx, dy] of moves) {
        const T = [300, 420, 560][Number(layer)];
        expect(Math.abs(Number(dx) % T), `${k} dx`).toBe(0);
        expect(Math.abs(Number(dy) % T), `${k} dy`).toBe(0);
      }
      expect(css).not.toContain("</");
    }
    expect(fxCss(".w", normalizeFx({}))).toBe("");
  });

  it("is part of a form's CSS when switched on", () => {
    const f = sampleForm();
    expect(designCss(f, "")).not.toContain("qf-fx");
    f.design.fx = normalizeFx({ kind: "snow" });
    expect(designCss(f, "")).toContain(".qf-fx>i:nth-child(3)");
  });
});

describe("holiday themes", () => {
  it("are readable and use real effects", () => {
    expect(HOLIDAYS.length).toBeGreaterThanOrEqual(12);
    expect(new Set(HOLIDAYS.map((h) => h.key)).size).toBe(HOLIDAYS.length);
    for (const h of HOLIDAYS) {
      expect(contrast(h.theme.text, h.theme.card), `${h.name} text on card`).toBeGreaterThanOrEqual(4.5);
      expect(contrast(h.theme.accentText, h.theme.accent), `${h.name} button text`).toBeGreaterThanOrEqual(4.5);
      expect(normalizeFx(h.fx).kind, h.name).not.toBe("none");
      expect(normalizeDesign({ theme: h.theme }).theme.font, `${h.name} font`).toBe(h.theme.font);
    }
  });
});
