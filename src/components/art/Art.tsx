/**
 * QueuedToGo's graphic motifs. Each one means something:
 *  - QueueRibbons: separate orders flowing together toward "go" (production, workflow).
 *  - Rings: an event and the guests gathering around it (events, guests).
 *  - Blueprint: measured lines and plans (making, setup, settings).
 *  - MoneyFlow: buyer → your account → your bank (payments).
 * All are decorative (aria-hidden), drawn with currentColor and CSS variables so they follow the section accent and dark mode.
 */

type ArtProps = { className?: string };

export function QueueRibbons({ className, animate = true }: ArtProps & { animate?: boolean }) {
  const paths = [
    "M-20 40 C 120 40, 180 150, 330 150 S 520 150, 640 150",
    "M-20 95 C 110 95, 190 150, 330 150",
    "M-20 205 C 110 205, 190 150, 330 150",
    "M-20 260 C 120 260, 180 150, 330 150",
  ];
  return (
    <svg className={`art art-ribbons${animate ? " flow" : ""}${className ? " " + className : ""}`} viewBox="0 0 640 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round">
        {paths.map((d, i) => <path key={i} d={d} className={`rb rb-${i}`} />)}
        {paths.map((d, i) => <path key={"f" + i} d={d} className={`rb-dash rb-dash-${i}`} />)}
        <path d="M330 150 H 600" className="rb-main" />
      </g>
      <g className="rb-nodes">
        <circle cx="90" cy="52" r="5" /><circle cx="70" cy="98" r="4" /><circle cx="150" cy="186" r="5" /><circle cx="120" cy="246" r="4" />
        <circle cx="330" cy="150" r="10" className="rb-hub" />
        <circle cx="330" cy="150" r="22" className="rb-halo" />
      </g>
      <path d="M592 132 L 622 150 L 592 168" className="rb-arrow" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Rings({ className }: ArtProps) {
  return (
    <svg className={`art art-rings${className ? " " + className : ""}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <g fill="none">
        <circle cx="250" cy="150" r="130" className="rg rg-1" />
        <circle cx="250" cy="150" r="96" className="rg rg-2" />
        <circle cx="250" cy="150" r="62" className="rg rg-3" />
      </g>
      <circle cx="250" cy="150" r="30" className="rg-core" />
      <g className="rg-dots">
        <circle cx="154" cy="150" r="6" /><circle cx="250" cy="54" r="5" /><circle cx="318" cy="82" r="7" /><circle cx="346" cy="196" r="5" />
        <circle cx="188" cy="102" r="4" /><circle cx="222" cy="240" r="6" /><circle cx="300" cy="258" r="4" /><circle cx="140" cy="214" r="5" />
      </g>
    </svg>
  );
}

export function Blueprint({ className }: ArtProps) {
  return (
    <svg className={`art art-blueprint${className ? " " + className : ""}`} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <pattern id="bp-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0 H0 V20" fill="none" className="bp-fine" /></pattern>
      </defs>
      <rect width="400" height="300" fill="url(#bp-grid)" />
      <g fill="none" className="bp-lines">
        <rect x="150" y="60" width="180" height="120" rx="4" />
        <path d="M150 210 H330" /><path d="M150 204 V216 M330 204 V216" />
        <path d="M360 60 V180" /><path d="M354 60 H366 M354 180 H366" />
        <circle cx="240" cy="120" r="34" />
        <path d="M206 120 H274 M240 86 V154" />
      </g>
      <path d="M90 250 A 160 160 0 0 1 250 90" fill="none" className="bp-arc" />
    </svg>
  );
}

export function MoneyFlow({ className }: ArtProps) {
  return (
    <svg className={`art art-money${className ? " " + className : ""}`} viewBox="0 0 520 160" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round">
        <path d="M92 80 H208" className="mf-line" /><path d="M312 80 H428" className="mf-line" />
        <path d="M92 80 H208" className="mf-pulse" /><path d="M312 80 H428" className="mf-pulse mf-pulse-2" />
      </g>
      <g className="mf-node"><rect x="20" y="44" width="72" height="72" rx="18" /><path d="M42 70 h28 v26 h-28z M48 70 v-6 a8 8 0 0 1 16 0 v6" fill="none" className="mf-ic" /></g>
      <g className="mf-node mf-you"><rect x="208" y="34" width="104" height="92" rx="22" /><path d="M236 70 h48 l-4 32 h-40z M244 70 l6 -12 h20 l6 12" fill="none" className="mf-ic" /></g>
      <g className="mf-node"><rect x="428" y="44" width="72" height="72" rx="18" /><path d="M444 76 l20 -10 l20 10 M448 80 v18 M458 80 v18 M470 80 v18 M480 80 v18 M444 102 h40" fill="none" className="mf-ic" /></g>
    </svg>
  );
}
