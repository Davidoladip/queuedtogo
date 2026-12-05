"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

export type ShowcaseItem = {
  key: string;
  business: string;
  label: string;
  kind: string;
  shows: string;
  swatch: [string, string];
  pages: { cover: string[]; form: string[]; thanks: string[] };
};
type Stage = "cover" | "form" | "thanks";
type Device = "phone" | "desktop";

const STAGES: [Stage, string][] = [["cover", "Cover"], ["form", "Form"], ["thanks", "Thank you"]];
const SIZE: Record<Device, { w: number; h: number }> = { phone: { w: 390, h: 800 }, desktop: { w: 1280, h: 820 } };

/**
 * The homepage form showcase: pick a sample brand, then flip between its cover, main form and thank-you page.
 * Each page is the sample running in the real form renderer (in a frame, at true phone or desktop width),
 * so what you see is exactly what guests would see. The three pages of the chosen sample load together
 * and crossfade, so switching between them is instant. Nothing typed into a sample is saved.
 */
export function FormShowcase({ samples }: { samples: ShowcaseItem[] }) {
  const [pick, setPick] = useState(0);
  const [stage, setStage] = useState<Stage>("cover");
  const [device, setDevice] = useState<Device>("phone");
  const [scale, setScale] = useState(0.8);
  const box = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const s = samples[pick];
  const size = SIZE[device];

  // Fit the frame to the space it has.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const maxH = device === "phone" ? 660 : 560;
      setScale(Math.min(1, w / size.w, maxH / size.h));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [device, size.w, size.h]);

  const onTabKey = (e: KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + STAGES.length) % STAGES.length;
    setStage(STAGES[n][0]);
    tabs.current[n]?.focus();
  };

  return (
    <div className="fs">
      <div className="fs-pick" role="radiogroup" aria-label="Sample brand">
        {samples.map((x, i) => (
          <button key={x.key} type="button" role="radio" aria-checked={i === pick} className="fs-chip" onClick={() => { setPick(i); setStage("cover"); }}
            style={{ ["--a" as string]: x.swatch[0], ["--b" as string]: x.swatch[1] }}>
            <i aria-hidden="true" />
            <span><b>{x.label}</b><small>{x.kind}</small></span>
          </button>
        ))}
      </div>

      <div className="fs-stage">
        <div className="fs-bar">
          <div className="fs-tabs" role="tablist" aria-label="Page of the sample form" style={{ ["--i" as string]: STAGES.findIndex(([k]) => k === stage) }}>
            {STAGES.map(([k, t], i) => (
              <button key={k} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`fs-tab-${k}`} aria-selected={stage === k} aria-controls="fs-panel"
                tabIndex={stage === k ? 0 : -1} onClick={() => setStage(k)} onKeyDown={(e) => onTabKey(e, i)}>
                {t}
              </button>
            ))}
          </div>
          <div className="fs-dev" role="radiogroup" aria-label="Screen size">
            <button type="button" role="radio" aria-checked={device === "phone"} onClick={() => setDevice("phone")} data-tip="Phone">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.5h2" /></svg><span className="sr-only">Phone</span>
            </button>
            <button type="button" role="radio" aria-checked={device === "desktop"} onClick={() => setDevice("desktop")} data-tip="Desktop">
              <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="4" width="19" height="12.5" rx="2" /><path d="M8.5 20.5h7M12 16.5v4" /></svg><span className="sr-only">Desktop</span>
            </button>
          </div>
        </div>

        <div ref={box} className={`fs-view fs-${device}`} id="fs-panel" role="tabpanel" aria-labelledby={`fs-tab-${stage}`}>
          <div className="fs-frame" style={{ width: size.w * scale + (device === "phone" ? 20 : 0), height: size.h * scale + (device === "phone" ? 20 : 34) }}>
            {device === "desktop" && <div className="fs-chrome" aria-hidden="true"><i /><i /><i /><span>{s.business.toLowerCase().replace(/[^a-z]+/g, "")}.queuedtogo.com</span></div>}
            <div className="fs-screen" style={{ width: size.w * scale, height: size.h * scale }}>
              {STAGES.map(([k, t]) => (
                <iframe key={`${s.key}-${k}`} src={`/demo/sample/${s.key}?frame=1&view=${k}`} title={`${s.label} sample, ${t.toLowerCase()} page (working demo)`}
                  loading="lazy" className={stage === k ? "on" : undefined} aria-hidden={stage === k ? undefined : true} tabIndex={stage === k ? 0 : -1}
                  style={{ width: size.w, height: size.h, transform: `scale(${scale})` }} />
              ))}
            </div>
          </div>
        </div>

        <div className="fs-meta">
          <p className="fs-brand"><b>{s.business}</b> <span>Fictional brand · {s.kind}</span></p>
          <ul className="fs-tags" aria-label={`What this ${STAGES.find(([k]) => k === stage)?.[1].toLowerCase()} page uses`}>
            {s.pages[stage].map((t) => <li key={t}>{t}</li>)}
          </ul>
          <a className="fs-open" href={`/demo/sample/${s.key}?view=${stage}`}>Open full screen<span className="sr-only">: {s.label}</span></a>
        </div>
      </div>
    </div>
  );
}

/** Seasonal themes: one activation form re-themed with the builder's real holiday scenes, backgrounds, fonts and colours. */
export function SeasonPreview({ seasons }: { seasons: { key: string; label: string; accent: string }[] }) {
  const [k, setK] = useState(seasons[0].key);
  return (
    <div className="sp">
      <div className="sp-chips" role="radiogroup" aria-label="Season or occasion">
        {seasons.map((s) => (
          <button key={s.key} type="button" role="radio" aria-checked={k === s.key} onClick={() => setK(s.key)} style={{ ["--c" as string]: s.accent }}>{s.label}</button>
        ))}
      </div>
      <div className="sp-frame">
        <iframe key={k} src={`/demo/season/${k}`} title={`Sample cover page themed for ${seasons.find((s) => s.key === k)?.label}`} loading="lazy" />
      </div>
    </div>
  );
}
