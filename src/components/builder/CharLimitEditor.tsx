"use client";

import { useId, useState } from "react";
import { CHAR_CAP, type FormField } from "@/lib/design/engine";
import { Toggle } from "./controls";
type PatchField = (id: string, fn: (x: FormField) => void, key?: string) => void;

/** One whole-number box; empty means "no limit". Keeps what's typed until it's a usable number. */
function CountBox({ label, value, max, onChange }: { label: string; value: number | undefined; max: number; onChange: (v: number | undefined) => void }) {
  const id = useId();
  const [text, setText] = useState(value ? String(value) : "");
  const [shown, setShown] = useState(value);
  if (value !== shown) { setShown(value); if (Number(text) !== value) setText(value ? String(value) : ""); }
  return (
    <div className="field cl-box">
      <label htmlFor={id}>{label}</label>
      <input id={id} type="number" inputMode="numeric" min={1} max={max} step={1} value={text} placeholder="No limit"
        onChange={(e) => {
          setText(e.target.value);
          const n = Math.floor(Number(e.target.value));
          if (e.target.value === "") onChange(undefined);
          else if (Number.isFinite(n) && n >= 1) onChange(Math.min(n, max));
        }} />
    </div>
  );
}

/** Short and long answers: the most and fewest characters guests can type, and the counter. */
export function CharLimitEditor({ f, patch }: { f: FormField; patch: PatchField }) {
  const cap = f.type === "long" ? CHAR_CAP.long : CHAR_CAP.short;
  const { maxChars, minChars } = f.config;
  const set = (k: "maxChars" | "minChars", v: number | undefined) =>
    patch(f.id, (x) => { if (v) x.config[k] = v; else delete x.config[k]; }, k);
  const bad = !!(maxChars && minChars && minChars > maxChars);
  return (
    <fieldset className="cl-ed">
      <legend className="b-label">Character limit</legend>
      <div className="cl-row">
        <CountBox label="Most characters" value={maxChars} max={cap} onChange={(v) => set("maxChars", v)} />
        <CountBox label="Fewest characters" value={minChars} max={cap} onChange={(v) => set("minChars", v)} />
      </div>
      <span className={`b-note ${bad ? "cl-warn" : "muted"}`} role={bad ? "alert" : undefined}>
        {bad ? `Fewest is more than most, so guests will need exactly ${maxChars} characters. Lower the fewest.`
          : `Leave a box empty for no limit. Answers can be up to ${cap.toLocaleString("en-US")} characters.`}
      </span>
      {(maxChars || minChars) && (
        <Toggle label="Show a character counter" hint="Guests see the limit and how many characters they've typed." checked={f.config.showCount !== false}
          onChange={(v) => patch(f.id, (x) => { if (v) delete x.config.showCount; else x.config.showCount = false; })} />
      )}
    </fieldset>
  );
}
