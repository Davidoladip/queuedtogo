"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { fontStack, srcOf, type FormField, type FormModel } from "@/lib/design/engine";
import { boxFor, mockChoice, mockItems, type MockAnswers } from "@/lib/design/mockup";

/**
 * The customer's personalization drawn live on a mock-up of the item they're customising. It follows the
 * form's own inputs: the text as they type, the item they pick (each option's artwork is its photo), the
 * font they pick and the thread colour they pick. The lettering is sized to fit the area set for that item.
 */
export function MockupPreview({ form, f, assetBase, editing }: { form: FormModel; f: FormField; assetBase: string; editing?: boolean }) {
  const mk = f.config.mockup!;
  const root = useRef<HTMLDivElement>(null);
  const boxEl = useRef<HTMLDivElement>(null);
  const [a, setA] = useState<MockAnswers>({ text: "", item: null, font: null, color: null });
  const [px, setPx] = useState(24);

  // Read the answers this preview follows from the form, whenever anything in it changes.
  useEffect(() => {
    const formEl = root.current?.closest("form");
    if (!formEl) return;
    const read = () => {
      const fd = new FormData(formEl);
      const get = (k: string | null) => (k ? String(fd.get(k) ?? "") || null : null);
      setA({ text: String(fd.get(f.id) ?? ""), item: get(mk.items), font: get(mk.fontFrom), color: get(mk.colorFrom) });
    };
    read();
    formEl.addEventListener("input", read);
    formEl.addEventListener("change", read);
    return () => { formEl.removeEventListener("input", read); formEl.removeEventListener("change", read); };
  }, [f.id, mk.items, mk.fontFrom, mk.colorFrom]);

  const items = mockItems(form, mk);
  const pick = mockChoice(form, mk, a);
  const item = pick.item ?? items[0] ?? null;
  const chosen = !!pick.item || !mk.items;
  const box = boxFor(mk, item?.key ?? "own");
  // The builder shows the first item before anything is picked: give it that item's fixed colour too.
  const ink = (!pick.item && item && mk.itemColor?.[item.key]) || pick.color;
  const stack = fontStack(pick.font, form);
  const typed = a.text.trim();
  const text = typed || (editing ? f.placeholder || "ABC" : f.placeholder || "Your text");
  const lines = text.split(/\r?\n/).slice(0, 4);
  const src = item ? srcOf(item.src, assetBase) : null;

  // Size the lettering to fit its area (after the font has loaded, so the measurement is right).
  useLayoutEffect(() => {
    const el = boxEl.current;
    if (!el) return;
    let live = true;
    const fit = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h) return;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = `100px ${stack}`;
      const widest = Math.max(1, ...lines.map((l) => ctx.measureText(l).width));
      const next = Math.max(6, Math.min((h * 0.84) / (lines.length * 1.08), (w * 0.94 * 100) / widest));
      if (live) setPx(Math.round(next * 10) / 10);
    };
    fit();
    const fam = stack.split(",")[0];
    document.fonts?.load(`100px ${fam}`, text).then(fit).catch(() => {});
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => { live = false; ro.disconnect(); };
  }, [stack, text, lines.length, box.w, box.h, item?.key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length) return editing ? <p className="qf-mock-empty">Add item photos to show the live preview.</p> : null;
  return (
    <div ref={root} className={`qf-mock${chosen ? "" : " waiting"}`} data-look={mk.look}>
      <div className="qf-mock-stage" role="img" aria-label={typed ? `Preview of "${typed}"${item?.label ? ` on the ${item.label}` : ""}` : "Preview of your personalization"}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" draggable={false} />
        ) : <div className="qf-mock-blank" />}
        <div ref={boxEl} className="qf-mock-box" style={{ left: `${box.x}%`, top: `${box.y}%`, width: `${box.w}%`, height: `${box.h}%`, transform: box.r ? `rotate(${box.r}deg)` : undefined }}>
          <span className={`qf-mock-text${typed ? "" : " ghost"}`} style={{ fontFamily: stack, fontSize: `${px}px`, color: ink, ["--ink" as string]: ink }}>
            {lines.map((l, i) => <span key={i}>{l || " "}</span>)}
          </span>
        </div>
      </div>
      {!chosen && <p className="qf-mock-note">Choose an item to see your personalization on it.</p>}
    </div>
  );
}
