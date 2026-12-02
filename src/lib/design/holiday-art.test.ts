import { describe, expect, it } from "vitest";
import { HOLIDAY_LINERS, SCENES, SCENE_KEYS, holidayLinerUrl, isSceneKey, sceneCss } from "./holiday-art";
import { ENVELOPE_STYLES, normalizeDesign, normalizeSettings } from "./engine";
import { HOLIDAYS } from "./fx";
import { applyHoliday } from "./holidays-apply";
import { templateByKey } from "../templates";

describe("holiday artwork", () => {
  it("has a scene for every holiday theme, drawn as safe SVG", () => {
    for (const h of HOLIDAYS) expect(SCENES[h.key as keyof typeof SCENES], h.key).toBeTruthy();
    for (const k of SCENE_KEYS.filter((k) => k !== "none")) {
      const css = sceneCss(".w", k);
      expect(css, k).toContain(".w .qf-scene-t{");
      expect(css, k).toContain("data:image/svg+xml,");
      expect(css, k).not.toMatch(/<|<\//);
    }
    expect(sceneCss(".w", "none")).toBe("");
  });
  it("is saved with the design, and only known scenes", () => {
    expect(normalizeDesign({}).scene).toBe("none");
    expect(normalizeDesign({ scene: "halloween" }).scene).toBe("halloween");
    expect(normalizeDesign({ scene: "javascript:" }).scene).toBe("none");
    expect(isSceneKey("christmas")).toBe(true);
  });
  it("draws every holiday liner and envelope paper", () => {
    for (const p of HOLIDAY_LINERS) expect(holidayLinerUrl(p)?.url, p).toMatch(/^url\("data:image\/svg\+xml,/);
    expect(holidayLinerUrl("diagonal")).toBeNull();
    const env = (e: Record<string, unknown>) => normalizeSettings({ cover: { envelope: e } }).cover.envelope;
    expect(env({ paper: "snowflakes", linerPattern: "holly" })).toMatchObject({ paper: "snowflakes", linerPattern: "holly" });
  });
  it("has a holiday envelope for every holiday theme", () => {
    for (const h of HOLIDAYS) expect(ENVELOPE_STYLES.find((s) => s.holiday && s.key === h.key), h.key).toBeTruthy();
  });
  it("applying a holiday theme sets the scene, animation and envelope, and keeps the words", () => {
    const f = templateByKey("wedding")!.build();
    const front = f.settings.cover.envelope.front, on = f.settings.cover.envelope.on, title = f.title;
    applyHoliday(f, "christmas");
    expect(f.design.scene).toBe("christmas");
    expect(f.design.fx.kind).toBe("snow");
    expect(f.settings.cover.envelope).toMatchObject({ color: "#B71C2B", linerPattern: "holly", front, on });
    expect(f.title).toBe(title);
  });
});
