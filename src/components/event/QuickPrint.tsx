"use client";

import { useEffect, useRef, useState } from "react";

/**
 * One-click print of an order's 4×6 ticket. Opens the print page (?auto=1) in a small window that shows the
 * print dialog at once and closes itself afterwards, so you stay on the page you are on.
 * (A hidden frame would be smoother, but the site's security headers forbid framing any of its pages.)
 */
export function QuickPrint({ href, label = "Print", className = "btn small ghost", title }: { href: string; label?: string; className?: string; title?: string }) {
  const [busy, setBusy] = useState(false);
  const win = useRef<Window | null>(null);
  const poll = useRef<number | undefined>(undefined);
  const url = `${href}${href.includes("?") ? "&" : "?"}auto=1`;

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || !win.current || e.source !== win.current) return;
      const type = (e.data as { type?: string } | null)?.type;
      if (type === "qtg-print-ready" || type === "qtg-print-done") setBusy(false);
    };
    window.addEventListener("message", onMsg);
    return () => { window.removeEventListener("message", onMsg); window.clearInterval(poll.current); };
  }, []);

  const go = () => {
    window.clearInterval(poll.current);
    const w = window.open(url, "qtg-print", "popup,width=520,height=760");
    // Popups blocked: open the ticket here instead (Back returns to this page).
    if (!w) { window.location.assign(url); return; }
    win.current = w;
    setBusy(true);
    const started = Date.now();
    poll.current = window.setInterval(() => {
      if (w.closed || Date.now() - started > 15000) { window.clearInterval(poll.current); setBusy(false); }
    }, 400);
  };

  return (
    <button type="button" className={className} onClick={go} disabled={busy} aria-busy={busy} title={title ?? "Print this order’s 4×6 ticket"}>
      <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
      {busy ? "Opening…" : label}
    </button>
  );
}
