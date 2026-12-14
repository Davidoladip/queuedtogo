import Link from "next/link";
import { useId } from "react";
import { MARK_ARROW, MARK_RING, MARK_VIEWBOX, WORD_GREEN, WORD_INK, WORD_VIEWBOX } from "./logo-paths";

/** The Q-and-arrow mark. The Q takes --brand-ink, so it turns white on dark backgrounds. */
export function LogoMark({ className = "brand-mark" }: { className?: string }) {
  // Each logo needs its own gradient id: a logo hidden with display:none (the phone's sidebar)
  // would otherwise own the shared one, and the visible logo's arrow would paint nothing.
  const grad = `qtg-arrow-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <svg className={className} viewBox={MARK_VIEWBOX} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={grad} x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#1CBF7E" />
          <stop offset="1" stopColor="#3FEDB0" />
        </linearGradient>
      </defs>
      <path fill="var(--brand-ink)" fillRule="evenodd" d={MARK_RING} />
      <path fill={`url(#${grad})`} fillRule="evenodd" d={MARK_ARROW} />
    </svg>
  );
}

/** QueuedToGo logo: the mark, then the wordmark ("Queued" in ink, "ToGo" in green). */
export function Logo({ href = "/", compact }: { href?: string; /** Smaller, for the app sidebar and phone bar. */ compact?: boolean }) {
  return (
    <Link href={href} className={`brand${compact ? " compact" : ""}`} aria-label="QueuedToGo home">
      <LogoMark />
      <span className="brand-name">
        <svg className="brand-word" viewBox={WORD_VIEWBOX} aria-hidden="true" focusable="false">
          <path fill="var(--brand-ink)" fillRule="evenodd" d={WORD_INK} />
          <path fill="var(--brand-green)" fillRule="evenodd" d={WORD_GREEN} />
        </svg>
      </span>
    </Link>
  );
}
