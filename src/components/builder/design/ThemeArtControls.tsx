"use client";

import { useRef, type PointerEvent as RPointerEvent, type KeyboardEvent } from "react";
import { ART_HEIGHTS, THEME_ART_DEFAULT, type ThemeArt } from "@/lib/design/engine";
import { useDesign } from "./context";
import { CColor, CSeg } from "./controls";

/**
 * Adjust how the theme's event artwork sits in the form: fit, focal point, zoom, banner height and overlap,
 * side, colour wash and blur. Only the settings that matter for the current layout are shown.
 */
export function ThemeArtControls({ src }: { src: string }) {
  const { form, apply, update } = useDesign();
  const a = form.design.artLook;
  const layout = form.design.theme.layout;
  const pad = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const tintNow = a.tint ?? (layout === "background" ? 35 : 0);

  const setFocus = (e: RPointerEvent<HTMLDivElement>) => {
    const r = pad.current?.getBoundingClientRect();
    if (!r) return;
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    apply("ta.x", x, true);
    apply("ta.y", y, true);
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    const d: Record<string, [string, number]> = { ArrowLeft: ["x", -step], ArrowRight: ["x", step], ArrowUp: ["y", -step], ArrowDown: ["y", step] };
    const m = d[e.key];
    if (!m) return;
    e.preventDefault();
    const [k, n] = m;
    apply(`ta.${k}`, Math.min(100, Math.max(0, a[k as "x" | "y"] + n)), true);
  };
  const changed = (Object.keys(THEME_ART_DEFAULT) as (keyof ThemeArt)[]).some((k) => a[k] !== THEME_ART_DEFAULT[k]);

  return (
    <div className="ta">
      <span className="cl">Artwork placement</span>
      <CSeg label="Fit" value={a.fit} options={[["cover", "Fill and crop"], ["contain", "Show whole image"]]} onPick={(v) => apply("ta.fit", v)} />

      <div className="c">
        <span className="cl" id="ta-focus-l">Focal point</span>
        <div ref={pad} className="ta-pad" role="slider" tabIndex={0} aria-labelledby="ta-focus-l"
          aria-valuetext={`${a.x}% from the left, ${a.y}% from the top`} aria-valuenow={a.x} aria-valuemin={0} aria-valuemax={100}
          onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); setFocus(e); }}
          onPointerMove={(e) => { if (dragging.current) setFocus(e); }}
          onPointerUp={() => { dragging.current = false; }} onKeyDown={onKey}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" draggable={false} />
          <i className="ta-dot" style={{ left: `${a.x}%`, top: `${a.y}%` }} aria-hidden="true" />
        </div>
        <span className="hint">Click or drag to choose what stays in view when the artwork is cropped. Arrow keys move it too.</span>
      </div>

      <Range label="Zoom" k="zoom" value={a.zoom} min={100} max={250} step={5} unit="%" />
      {(layout === "banner" || layout === "side") && (
        <CSeg label={layout === "side" ? "Artwork height on phones" : "Banner height"} value={a.height} options={ART_HEIGHTS} onPick={(v) => apply("ta.height", v)} />
      )}
      {layout === "banner" && <Range label="Form overlaps the artwork" k="overlap" value={a.overlap} min={0} max={120} step={4} unit="px" />}
      {layout === "side" && <CSeg label="Artwork side" value={a.side} options={[["left", "Left"], ["right", "Right"]]} onPick={(v) => apply("ta.side", v)} />}
      <Range label="Colour wash" k="tint" value={tintNow} min={0} max={90} step={5} unit="%" />
      {tintNow > 0 && <CColor label="Wash colour" path="ta.tintColor" value={a.tintColor} clear />}
      {layout === "background" && <Range label="Blur" k="blur" value={a.blur} min={0} max={20} step={1} unit="px" />}
      {changed && (
        <button type="button" className="linkbtn" style={{ fontSize: 13, alignSelf: "flex-start" }}
          onClick={() => update((d) => { d.design.artLook = { ...THEME_ART_DEFAULT }; })}>Reset artwork placement</button>
      )}
    </div>
  );
}

function Range({ label, k, value, min, max, step, unit }: { label: string; k: keyof ThemeArt; value: number; min: number; max: number; step: number; unit: string }) {
  const { apply } = useDesign();
  const id = `ta-${k}`;
  return (
    <div className="c">
      <label className="cl" htmlFor={id}>{label}</label>
      <div className="b-num-row">
        <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => apply(`ta.${k}`, Number(e.target.value), true)} />
        <output htmlFor={id} className="ta-out">{value}{unit}</output>
      </div>
    </div>
  );
}
