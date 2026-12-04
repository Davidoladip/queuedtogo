/** Empty-state illustrations. Line drawings in the section accent with a ticket-yellow highlight; decorative only. */
export type IlloKind = "forms" | "inbox" | "guests" | "search" | "links";

export function Illo({ kind, className }: { kind: IlloKind; className?: string }) {
  return (
    <svg className={`illo illo-${kind}${className ? " " + className : ""}`} viewBox="0 0 168 112" aria-hidden="true" focusable="false">
      <ellipse cx="84" cy="102" rx="58" ry="6" className="il-shadow" />
      {kind === "forms" && <>
        <rect x="40" y="22" width="52" height="68" rx="6" className="il-card il-back" transform="rotate(-10 66 56)" />
        <rect x="76" y="20" width="52" height="68" rx="6" className="il-card il-back" transform="rotate(9 102 54)" />
        <rect x="58" y="14" width="52" height="72" rx="6" className="il-card" />
        <rect x="66" y="24" width="30" height="5" rx="2.5" className="il-ink" /><rect x="66" y="36" width="36" height="7" rx="3" className="il-line" />
        <rect x="66" y="48" width="36" height="7" rx="3" className="il-line" /><rect x="66" y="66" width="36" height="10" rx="5" className="il-accent" />
      </>}
      {kind === "inbox" && <>
        <path d="M36 66 L50 44 H118 L132 66 V92 H36 Z" className="il-card" />
        <path d="M36 66 H64 L70 76 H98 L104 66 H132" className="il-stroke" fill="none" />
        <g className="il-drop"><rect x="66" y="10" width="36" height="22" rx="4" className="il-ticket" /><circle cx="66" cy="21" r="3" className="il-bg" /><circle cx="102" cy="21" r="3" className="il-bg" /></g>
        <path d="M84 38 V50" className="il-stroke il-dash" />
      </>}
      {kind === "guests" && <>
        <circle cx="84" cy="56" r="40" className="il-ring" /><circle cx="84" cy="56" r="26" className="il-ring il-dash" />
        <circle cx="84" cy="56" r="12" className="il-accent" />
        {[[44, 56], [84, 16], [124, 56], [58, 26], [112, 28], [60, 88], [110, 86]].map(([x, y], i) => (
          <g key={i}><circle cx={x} cy={y! - 4} r="5" className={i % 3 === 0 ? "il-ticket" : "il-ink"} /><path d={`M${x! - 7} ${y! + 7} a7 6 0 0 1 14 0`} className={i % 3 === 0 ? "il-ticket" : "il-ink"} /></g>
        ))}
      </>}
      {kind === "search" && <>
        <rect x="34" y="34" width="72" height="40" rx="6" className="il-ticket-soft" /><circle cx="34" cy="54" r="5" className="il-bg" /><circle cx="106" cy="54" r="5" className="il-bg" />
        <rect x="46" y="46" width="34" height="6" rx="3" className="il-ink" /><rect x="46" y="58" width="24" height="5" rx="2.5" className="il-line" />
        <circle cx="106" cy="50" r="20" className="il-glass" /><path d="M120 64 L136 80" className="il-handle" />
      </>}
      {kind === "links" && <>
        <rect x="18" y="38" width="54" height="34" rx="6" className="il-card" transform="rotate(-6 45 55)" />
        <rect x="96" y="38" width="54" height="34" rx="6" className="il-card" transform="rotate(6 123 55)" />
        <path d="M62 56 C 74 40, 94 40, 106 56" className="il-stroke il-dash" fill="none" />
        <rect x="74" y="44" width="20" height="12" rx="6" className="il-chain" /><rect x="80" y="52" width="20" height="12" rx="6" className="il-chain il-chain-2" />
      </>}
    </svg>
  );
}
