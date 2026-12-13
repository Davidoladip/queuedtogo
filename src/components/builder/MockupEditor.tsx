"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from "react";
import { FONT_OPT_GROUPS, srcOf, type FormField, type FormModel } from "@/lib/design/engine";
import { processImage } from "@/lib/design/image";
import { artDefaultFor, emptyMeta } from "@/lib/design/media";
import { FONT_PICK_TYPES, ITEM_TYPES, MOCK_DEFAULT, MOCK_LOOKS, MOCK_MM, boxFor, mockItems, type MockBox, type Mockup } from "@/lib/design/mockup";
import { ColorInput, NumberInput, Seg, Toggle } from "./controls";
import type { Upload } from "./Builder";

type Patch = (id: string, fn: (f: FormField) => void, key?: string) => void;

/**
 * Settings for the live personalization preview on a short or long answer: which question holds the items
 * (each option's artwork is its photo) or one uploaded photo, where the lettering sits on each item, and
 * which answers set its font and colour. Also the lettering height used for the embroidery files.
 */
export function MockupEditor({ f, form, patch, upload, assetBase }: { f: FormField; form: FormModel; patch: Patch; upload: Upload; assetBase: string }) {
  const mk: Mockup = { ...MOCK_DEFAULT, ...f.config.mockup };
  const set = (fn: (m: Mockup) => void, key?: string) => patch(f.id, (x) => { const m = { ...MOCK_DEFAULT, ...x.config.mockup }; fn(m); x.config.mockup = m; }, key);
  const itemQs = form.fields.filter((q) => ITEM_TYPES.includes(q.type) && q.id !== f.id);
  const fontQs = form.fields.filter((q) => FONT_PICK_TYPES.includes(q.type) && q.id !== f.id && q.id !== mk.items);
  const colourQs = form.fields.filter((q) => q.type === "colors" || (q.config.swatches && q.type !== "image"));
  const items = mockItems(form, mk);
  const [cur, setCur] = useState(0);
  const item = items[Math.min(cur, Math.max(0, items.length - 1))];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const noArt = mk.items && items.length > 0 && items.every((it) => !it.src);
  const pickPhoto = async (file: File | undefined, done: (path: string, name: string) => void) => {
    if (!file) return;
    setErr(null); setBusy(true);
    try { const p = await processImage(file, 1400); const { path } = await upload(p); done(path, p.name); }
    catch (ex) { setErr((ex as Error).message); } finally { setBusy(false); }
  };
  /** Saves the photo as that option's artwork on the item question, so the form's buttons show it too. */
  const setItemPhoto = (i: number) => (path: string, name: string) => {
    if (!mk.items) return;
    patch(mk.items, (q) => {
      const meta = [...(q.config.optMeta ?? [])];
      while (meta.length < q.options.length) meta.push(emptyMeta());
      meta[i] = { ...meta[i], art: { ...(meta[i].art ?? artDefaultFor("option")), src: { path }, name } };
      q.config.optMeta = meta;
    });
  };
  const fontQ = mk.fontFrom ? form.fields.find((q) => q.id === mk.fontFrom) : null;

  return (
    <div className="b-mock">
      <Toggle label="Live preview on a mock-up" checked={mk.on} onChange={(v) => set((m) => { m.on = v; if (v && !m.items && !m.image && itemQs[0]) m.items = itemQs[0].id; })} />
      <p className="muted b-note">As customers type, their personalization appears on the item they picked, in their font and colour. For live embroidery, engraving and printing.</p>
      {mk.on && (
        <>
          <label className="b-field">
            <span className="b-label">Item photos come from</span>
            <select value={mk.items ?? ""} onChange={(e) => set((m) => { m.items = e.target.value || null; })}>
              {itemQs.map((q) => <option key={q.id} value={q.id}>{q.label || "Untitled question"} (each option&apos;s artwork)</option>)}
              <option value="">One mock-up photo</option>
            </select>
          </label>
          {noArt && <p className="notice b-note">Add a photo of each item below. It also shows on that option&apos;s button.</p>}
          {!mk.items && (
            <label className="btn small" style={{ justifySelf: "start" }}>
              {busy ? "Uploading…" : mk.image ? "Replace mock-up photo" : "Upload mock-up photo"}
              <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={async (e) => {
                const file = e.target.files?.[0]; e.target.value = "";
                void pickPhoto(file, (path) => set((m) => { m.image = { path }; }));
              }} />
            </label>
          )}
          {err && <div className="notice error" role="alert">{err}</div>}

          {items.length > 0 && item && (
            <div className="b-mock-area">
              <span className="b-label">Where the lettering goes</span>
              {items.length > 1 && (
                <div className="b-mock-items" role="tablist" aria-label="Item">
                  {items.map((it, i) => (
                    <button key={it.key} type="button" role="tab" aria-selected={it.key === item.key} onClick={() => setCur(i)}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      {srcOf(it.src, assetBase) ? <img src={srcOf(it.src, assetBase)!} alt="" /> : <i aria-hidden="true" />}<span>{it.label}</span>
                    </button>
                  ))}
                </div>
              )}
              {mk.items && (
                <label className="btn small" style={{ justifySelf: "start" }}>
                  {busy ? "Uploading…" : `${item.src ? "Replace" : "Upload"} photo of ${item.label}`}
                  <input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={(e) => {
                    const file = e.target.files?.[0]; e.target.value = "";
                    void pickPhoto(file, setItemPhoto(Number(item.key)));
                  }} />
                </label>
              )}
{srcOf(item.src, assetBase) ? (
              <>
              <BoxPad src={srcOf(item.src, assetBase)} box={boxFor(mk, item.key)} label={item.label || "the mock-up"}
                onChange={(b, k) => set((m) => { m.boxes = { ...m.boxes, [item.key]: b }; }, k)} />
              <NumberInput label="Rotate lettering" value={boxFor(mk, item.key).r} min={-45} max={45} step={1} suffix="°"
                onChange={(v) => set((m) => { m.boxes = { ...m.boxes, [item.key]: { ...boxFor(m, item.key), r: v } }; }, `mkr-${item.key}`)} />
              {items.length > 1 && (
                <button type="button" className="linkbtn" style={{ justifySelf: "start" }}
                  onClick={() => set((m) => { const b = boxFor(m, item.key); m.boxes = Object.fromEntries(items.map((it) => [it.key, { ...b }])); })}>
                  Use this area for every item
                </button>
              )}
              </>
              ) : <p className="muted b-note">Once {item.label || "this item"} has a photo, you&apos;ll mark where the lettering goes on it.</p>}
            </div>
          )}

          <label className="b-field">
            <span className="b-label">Font</span>
            <select value={mk.fontFrom ?? ""} onChange={(e) => set((m) => { m.fontFrom = e.target.value || null; m.fontMap = []; })}>
              <option value="">Always the same font</option>
              {fontQs.map((q) => <option key={q.id} value={q.id}>Follow the answer to “{q.label || "Untitled question"}”</option>)}
            </select>
          </label>
          {fontQ ? (
            <div className="b-mock-fonts">
              {fontQ.options.map((o, i) => o.trim() && (
                <label key={i} className="b-field">
                  <span className="b-label">{o}</span>
                  <FontSelect value={mk.fontMap[i] ?? ""} empty="Same font as its button" onChange={(v) => set((m) => { const fm = [...m.fontMap]; while (fm.length <= i) fm.push(""); fm[i] = v; m.fontMap = fm; })} />
                </label>
              ))}
            </div>
          ) : (
            <label className="b-field"><span className="b-label">Lettering font</span><FontSelect value={mk.font} onChange={(v) => set((m) => { m.font = v || "head"; })} /></label>
          )}

          <label className="b-field">
            <span className="b-label">Colour</span>
            <select value={mk.colorFrom ?? ""} onChange={(e) => set((m) => { m.colorFrom = e.target.value || null; })}>
              <option value="">Always the same colour</option>
              {colourQs.map((q) => <option key={q.id} value={q.id}>Follow the answer to “{q.label || "Untitled question"}”</option>)}
            </select>
          </label>
          <ColorInput label={mk.colorFrom ? "Colour before one is picked" : "Lettering colour"} value={mk.color} onChange={(v) => set((m) => { m.color = v || MOCK_DEFAULT.color; }, "mkc")} />
          {mk.items && items.length > 1 && (
            <fieldset className="b-mock-itemcol">
              <legend className="b-label">Colour on each item</legend>
              {items.map((it) => {
                const fixed = mk.itemColor?.[it.key];
                const setFixed = (v: string | null) => set((m) => {
                  const next = { ...(m.itemColor ?? {}) };
                  if (v) next[it.key] = v; else delete next[it.key];
                  m.itemColor = next;
                }, `mkic${it.key}`);
                return (
                  <div key={it.key} className="b-mock-itemcol-row">
                    <label className="b-field">
                      <span className="b-label">{it.label}</span>
                      <select value={fixed ? "fixed" : ""} onChange={(e) => setFixed(e.target.value ? (fixed ?? mk.color) : null)}>
                        <option value="">{mk.colorFrom ? "Customer\u2019s pick" : "Same as above"}</option>
                        <option value="fixed">Always one colour</option>
                      </select>
                    </label>
                    {fixed && <ColorInput label={`${it.label} colour`} value={fixed} onChange={(v) => setFixed(v || mk.color)} />}
                  </div>
                );
              })}
            </fieldset>
          )}
          <Seg label="Look" value={mk.look} options={MOCK_LOOKS} onChange={(v) => set((m) => { m.look = v as Mockup["look"]; })} />
          <NumberInput label="Lettering height in embroidery files" value={mk.mm} min={MOCK_MM[0]} max={MOCK_MM[1]} step={1} suffix="mm"
            onChange={(v) => set((m) => { m.mm = v; }, "mkmm")} />
          <p className="muted b-note">Each order&apos;s page on the board offers this lettering as SVG, DST, PES and JEF files at this height (capital letters).</p>
        </>
      )}
    </div>
  );
}

function FontSelect({ value, onChange, empty }: { value: string; onChange: (v: string) => void; empty?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Font">
      {empty && <option value="">{empty}</option>}
      {FONT_OPT_GROUPS.map((g) => <optgroup key={g.group} label={g.group}>{g.options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</optgroup>)}
    </select>
  );
}

/** Drag on the photo to draw the lettering area; drag the area to move it; arrow keys move it (Shift: resize). */
function BoxPad({ src, box, label, onChange }: { src: string | null; box: MockBox; label: string; onChange: (b: MockBox, key?: string) => void }) {
  const pad = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: "move" | "draw"; x0: number; y0: number; b0: MockBox } | null>(null);
  const pt = (e: RPointerEvent) => { const r = pad.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }; };
  const clampBox = (b: MockBox): MockBox => {
    const w = Math.min(100, Math.max(4, b.w)), h = Math.min(100, Math.max(4, b.h));
    return { ...b, w: +w.toFixed(1), h: +h.toFixed(1), x: +Math.min(100 - w, Math.max(0, b.x)).toFixed(1), y: +Math.min(100 - h, Math.max(0, b.y)).toFixed(1) };
  };
  const down = (e: RPointerEvent<HTMLDivElement>) => {
    const p = pt(e), inside = p.x >= box.x && p.x <= box.x + box.w && p.y >= box.y && p.y <= box.y + box.h;
    drag.current = { mode: inside ? "move" : "draw", x0: p.x, y0: p.y, b0: box };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current; if (!d) return;
    const p = pt(e);
    if (d.mode === "move") onChange(clampBox({ ...d.b0, x: d.b0.x + p.x - d.x0, y: d.b0.y + p.y - d.y0 }), "mkbox");
    else onChange(clampBox({ ...d.b0, x: Math.min(p.x, d.x0), y: Math.min(p.y, d.y0), w: Math.abs(p.x - d.x0), h: Math.abs(p.y - d.y0) }), "mkbox");
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    const s = e.altKey ? 0.5 : 2, m: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] };
    const v = m[e.key]; if (!v) return;
    e.preventDefault();
    onChange(clampBox(e.shiftKey ? { ...box, w: box.w + v[0], h: box.h + v[1] } : { ...box, x: box.x + v[0], y: box.y + v[1] }), "mkbox");
  };
  return (
    <div ref={pad} className="b-mock-pad" role="slider" tabIndex={0} aria-label={`Lettering area on ${label}`}
      aria-valuetext={`${Math.round(box.x)}% from the left, ${Math.round(box.y)}% from the top, ${Math.round(box.w)}% wide, ${Math.round(box.h)}% tall`}
      aria-valuenow={Math.round(box.x)} aria-valuemin={0} aria-valuemax={100}
      onPointerDown={down} onPointerMove={move} onPointerUp={() => { drag.current = null; }} onKeyDown={key}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src ? <img src={src} alt="" draggable={false} /> : <div className="b-mock-noimg">No photo yet</div>}
      <i className="b-mock-box" style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, transform: box.r ? `rotate(${box.r}deg)` : undefined }} aria-hidden="true"><b>ABC</b></i>
      <span className="b-mock-hint">Drag to draw the lettering area · drag it to move · arrow keys move it, Shift + arrows resize</span>
    </div>
  );
}
