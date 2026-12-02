"use client";

import { useRef } from "react";
import { ICONS, ICON_KEYS, MAX_ICON_CHOICES, type IconKey } from "@/lib/design/icons";
import type { FormField } from "@/lib/design/engine";
import { Seg, Toggle } from "./controls";

const Glyph = ({ k }: { k: IconKey }) => <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={ICONS[k].d} /></svg>;

/** One icon choice: pick its icon from the library (a small popover grid). */
function IconPicker({ value, label, onPick }: { value: IconKey; label: string; onPick: (k: IconKey) => void }) {
  const box = useRef<HTMLDetailsElement>(null);
  return (
    <details className="ic-pick" ref={box}>
      <summary aria-label={`Change icon for ${label || ICONS[value].name} (now ${ICONS[value].name})`}><Glyph k={value} /></summary>
      <div className="ic-grid" role="group" aria-label="Icons">
        {ICON_KEYS.map((k) => (
          <button key={k} type="button" aria-label={ICONS[k].name} aria-pressed={k === value} title={ICONS[k].name}
            onClick={() => { onPick(k); if (box.current) box.current.open = false; }}><Glyph k={k} /></button>
        ))}
      </div>
    </details>
  );
}

/** The choices for an Icon choice question: icon and label for each, order, one or several, and size. */
export function IconChoicesEditor({ f, patch }: { f: FormField; patch: (id: string, fn: (x: FormField) => void, key?: string) => void }) {
  const icons = (f.config.icons ?? []) as IconKey[];
  const set = (fn: (icons: IconKey[], opts: string[]) => void, key?: string) =>
    patch(f.id, (x) => { const ic = [...((x.config.icons ?? []) as IconKey[])], op = [...x.options]; fn(ic, op); x.config.icons = ic; x.options = op; }, key);
  return (
    <div className="ic-ed">
      <span className="b-label">Icons to choose from</span>
      <ul className="ic-rows">
        {icons.map((k, i) => (
          <li key={i} className="ic-row">
            <IconPicker value={k} label={f.options[i]} onPick={(nk) => set((ic, op) => {
              // Keep a custom label; replace the label when it was just the old icon's name.
              if (!op[i] || op[i] === ICONS[ic[i]]?.name) op[i] = ICONS[nk].name;
              ic[i] = nk;
            })} />
            <label className="field ic-label"><span className="sr-only">Label for icon {i + 1}</span>
              <input value={f.options[i] ?? ""} maxLength={60} placeholder={ICONS[k].name} onChange={(e) => set((_, op) => { op[i] = e.target.value; }, `icl${i}`)} />
            </label>
            <span className="ic-tools">
              <button type="button" className="b-icon" aria-label={`Move ${f.options[i] || "icon"} up`} disabled={i === 0}
                onClick={() => set((ic, op) => { [ic[i - 1], ic[i]] = [ic[i], ic[i - 1]]; [op[i - 1], op[i]] = [op[i], op[i - 1]]; })}>↑</button>
              <button type="button" className="b-icon" aria-label={`Move ${f.options[i] || "icon"} down`} disabled={i === icons.length - 1}
                onClick={() => set((ic, op) => { [ic[i + 1], ic[i]] = [ic[i], ic[i + 1]]; [op[i + 1], op[i]] = [op[i], op[i + 1]]; })}>↓</button>
              <button type="button" className="b-icon danger" aria-label={`Remove ${f.options[i] || "icon"}`} disabled={icons.length <= 1}
                onClick={() => set((ic, op) => { ic.splice(i, 1); op.splice(i, 1); })}>✕</button>
            </span>
          </li>
        ))}
      </ul>
      {icons.length < MAX_ICON_CHOICES && (
        <button type="button" className="btn small" style={{ alignSelf: "flex-start" }}
          onClick={() => set((ic, op) => { const next = ICON_KEYS.find((k) => !ic.includes(k)) ?? "star"; ic.push(next); op.push(ICONS[next].name); })}>+ Add icon</button>
      )}
      <Toggle label="Guests can pick more than one" checked={f.config.multiple === true} onChange={(v) => patch(f.id, (x) => { x.config.multiple = v; })}
        hint={f.config.multiple ? "Guests tap as many icons as they like." : "Guests tap one icon."} />
      <Seg label="Icon style" value={f.config.iconStyle ?? "puff"} options={[["puff", "3D embroidery"], ["embroidered", "Embroidered"], ["glossy", "Glossy 3D"]]}
        onChange={(v) => patch(f.id, (x) => { x.config.iconStyle = v; })} />
      <Seg label="Icon size" value={f.config.iconSize ?? "medium"} options={[["small", "Small"], ["medium", "Medium"], ["large", "Large"]]}
        onChange={(v) => patch(f.id, (x) => { x.config.iconSize = v; })} />
    </div>
  );
}
