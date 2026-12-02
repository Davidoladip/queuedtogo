import { describe, expect, it } from "vitest";
import { normalizeSwatches, swatchCss } from "./media";

describe("swatch shadows", () => {
  const items = [{ color: "#112233", label: "Navy" }];
  it("defaults to a soft shadow, keeps a valid choice and rejects anything else", () => {
    expect(normalizeSwatches({ items })!.shadow).toBe("soft");
    expect(normalizeSwatches({ items, shadow: "raised" })!.shadow).toBe("raised");
    expect(normalizeSwatches({ items, shadow: "none" })!.shadow).toBe("none");
    expect(normalizeSwatches({ items, shadow: "red;}" })!.shadow).toBe("soft");
  });
  it("draws the shadow, and keeps it under the selected outline", () => {
    const soft = swatchCss(".W", "f1__sw", normalizeSwatches({ items })!);
    expect(soft).toMatch(/\.qf-sw-dot\{[^}]*box-shadow:0 2px 5px/);
    expect(soft).toMatch(/input:checked\+\.qf-sw-dot[^{]*\{box-shadow:0 2px 5px[^}]*0 0 0 2px var\(--c\)/);
    expect(swatchCss(".W", "f1__sw", normalizeSwatches({ items, shadow: "raised" })!)).toContain("inset 0 2px 3px");
    const none = swatchCss(".W", "f1__sw", normalizeSwatches({ items, shadow: "none" })!);
    expect(none).not.toMatch(/\.qf-sw-dot\{width[^}]*box-shadow/);
    expect(none).toContain("{box-shadow:0 0 0 2px var(--c)");
  });
});
